import base64
import io
import json
import os
from typing import Any, Dict, List, Optional, Tuple

try:
    import google.generativeai as genai
    HAS_GEMINI = True
except ImportError:
    HAS_GEMINI = False
import numpy as np
import pandas as pd
import tensorflow as tf
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image, ImageOps
from tensorflow.keras.models import load_model

load_dotenv()


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
DATA_DIR = os.path.join(BASE_DIR, "data")


def _read_image_from_request() -> Tuple[Optional[Image.Image], Optional[str]]:
  if request.content_type and "application/json" in request.content_type:
    body = request.get_json(silent=True) or {}
    encoded = body.get("image")
    if isinstance(encoded, str) and encoded:
      if "," in encoded:
        encoded = encoded.split(",", 1)[1]
      try:
        raw = base64.b64decode(encoded)
        return Image.open(io.BytesIO(raw)).convert("RGB"), None
      except Exception:
        return None, "Invalid base64 image"
    return None, "No image provided"

  file = request.files.get("image") or request.files.get("file")
  if not file:
    return None, "No image provided"
  try:
    return Image.open(file.stream).convert("RGB"), None
  except Exception:
    return None, "Invalid image file"

def _get_lang() -> str:
  if request.content_type and "application/json" in request.content_type:
    body = request.get_json(silent=True) or {}
    value = body.get("lang")
  else:
    value = request.form.get("lang") or request.args.get("lang")
  return "zh" if value == "zh" else "en"


def _preprocess(img: Image.Image, size: Tuple[int, int]) -> np.ndarray:
  img = ImageOps.exif_transpose(img)
  resampling = getattr(Image, "Resampling", Image).LANCZOS
  img = ImageOps.fit(img, size, method=resampling)
  arr = np.array(img, dtype=np.float32) / 255.0
  arr = np.expand_dims(arr, axis=0)
  return arr


def _gemini_predict(img: Image.Image, lang: str = "zh", crop_context: str = "", crop_hint: str = "") -> Dict[str, Any]:
    if not HAS_GEMINI:
        raise ImportError("google-generativeai is not installed")
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY not found in environment")

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")

    hint_text = f"The user mentioned this crop is: {crop_hint}." if crop_hint else "The crop type is unknown. You MUST identify the crop species first based on visual features (leaves, stems, fruits)."

    prompt = f"""
    You are a world-class plant pathologist. Your task is to perform a detailed diagnostic analysis of the provided crop image.
    
    CRITICAL RULES:
    1. DO NOT DEFAULT TO TOMATO. Only diagnose as a tomato disease if you are 90% sure the plant is a tomato.
    2. BE OBJECTIVE: If the plant looks like rice, corn, or an unknown wild plant, treat it as such.
    3. NO FORCED MATCHING: If the visual signs don't match the knowledge base below, do not force a match. Report what you actually see.

    DIAGNOSTIC STRATEGY:
    1. HOST IDENTIFICATION: {hint_text}
    2. VISUAL ANALYSIS: Describe lesions, discoloration, patterns, and pest signs.
    3. DIFFERENTIAL DIAGNOSIS: Compare observed signs with the provided knowledge base, but stay open to other possibilities.
    4. FINAL CONCLUSION: Provide the most likely disease/pest name and confidence.

    KNOWLEDGE BASE FOR REFERENCE:
    {crop_context}

    RESPONSE FORMAT (JSON ONLY):
    {{
      "prediction": "Name of disease/pest",
      "confidence": 0-100,
      "crop_identified": "The species you identified (e.g., Tomato, Rice, Corn, etc.)",
      "details": {{
        "description": "Visual analysis summary",
        "symptoms": "Specific diagnostic signs found",
        "impact": "Economic/yield impact",
        "recommended_action": "Treatment/prevention steps",
        "differential_diagnosis": "Why this and not something else? Explicitly mention why it might NOT be a tomato if it looks like one."
      }}
    }}
    
    LANGUAGE: If lang is 'zh', use Chinese for all descriptive fields.
    """

    if lang == "zh":
        prompt += "\n请确保所有描述、症状、影响和建议均使用中文。分析过程请体现专业性。"

    # Convert PIL image to bytes for Gemini
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='JPEG')
    img_bytes = img_byte_arr.getvalue()

    response = model.generate_content([
        prompt,
        {"mime_type": "image/jpeg", "data": img_bytes}
    ])

    try:
        # Extract JSON from response text
        text = response.text
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]
        elif "```" in text:
            text = text.split("```")[1].split("```")[0]
        
        result = json.loads(text.strip())
        return result
    except Exception as e:
        print(f"Error parsing Gemini response: {e}")
        return {
            "prediction": "AI Analysis Failed",
            "confidence": 0,
            "details": {
                "description": f"Error: {str(e)}",
                "symptoms": "N/A",
                "impact": "N/A",
                "recommended_action": "Try again later or use local engine."
            }
        }


def _tflite_predict(interpreter: tf.lite.Interpreter, input_details: Any, output_details: Any, img: Image.Image) -> Dict[str, Any]:
  variants = [img, ImageOps.mirror(img)]
  scores_list = []
  for v in variants:
    x = _preprocess(v, (224, 224))
    interpreter.set_tensor(input_details[0]["index"], x)
    interpreter.invoke()
    out = interpreter.get_tensor(output_details[0]["index"])
    scores = out[0] if out is not None and len(out) else None
    if scores is None:
      raise RuntimeError("Empty model output")
    scores_list.append(scores)

  scores = np.mean(np.stack(scores_list, axis=0), axis=0)
  if scores is None:
    raise RuntimeError("Empty model output")
  idx = int(np.argmax(scores))
  conf = float(np.max(scores)) * 100.0
  topk = int(min(3, len(scores)))
  top_idx = np.argsort(scores)[::-1][:topk]
  top3 = [{"index": int(i), "confidence": float(scores[int(i)]) * 100.0} for i in top_idx]
  return {"index": idx, "confidence": conf, "scores": scores.tolist(), "top3": top3}


def _load_tflite(path: str):
  interpreter = tf.lite.Interpreter(model_path=path)
  interpreter.allocate_tensors()
  return interpreter, interpreter.get_input_details(), interpreter.get_output_details()


app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})


GENERAL_SIMPLE_MODEL_PATH = os.path.join(MODELS_DIR, "plant_disease_model.tflite")
GENERAL_RICH_MODEL_PATH = os.path.join(MODELS_DIR, "plant_disease_detection.tflite")
PADDY_MODEL_PATH = os.path.join(MODELS_DIR, "rice_model.h5")


GENERAL_SIMPLE_CLASS_NAMES = [
  "Apple___Apple_scab",
  "Apple___Black_rot",
  "Apple___Cedar_apple_rust",
  "Apple___healthy",
  "Blueberry___healthy",
  "Cherry_(including_sour)___Powdery_mildew",
  "Cherry_(including_sour)___healthy",
  "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot",
  "Corn_(maize)___Common_rust_",
  "Corn_(maize)___Northern_Leaf_Blight",
  "Corn_(maize)___healthy",
  "Grape___Black_rot",
  "Grape___Esca_(Black_Measles)",
  "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)",
  "Grape___healthy",
  "Orange___Haunglongbing_(Citrus_greening)",
  "Peach___Bacterial_spot",
  "Peach___healthy",
  "Pepper,_bell___Bacterial_spot",
  "Pepper,_bell___healthy",
  "Potato___Early_blight",
  "Potato___Late_blight",
  "Potato___healthy",
  "Raspberry___healthy",
  "Soybean___healthy",
  "Squash___Powdery_mildew",
  "Strawberry___Leaf_scorch",
  "Strawberry___healthy",
  "Tomato___Bacterial_spot",
  "Tomato___Early_blight",
  "Tomato___Late_blight",
  "Tomato___Leaf_Mold",
  "Tomato___Septoria_leaf_spot",
  "Tomato___Spider_mites Two-spotted_spider_mite",
  "Tomato___Target_Spot",
  "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
  "Tomato___Tomato_mosaic_virus",
  "Tomato___healthy",
]

_CROP_ZH = {
  "Apple": "苹果",
  "Blueberry": "蓝莓",
  "Cherry_(including_sour)": "樱桃",
  "Corn_(maize)": "玉米",
  "Grape": "葡萄",
  "Orange": "橙子",
  "Peach": "桃",
  "Pepper,_bell": "甜椒",
  "Potato": "土豆",
  "Raspberry": "树莓",
  "Soybean": "大豆",
  "Squash": "南瓜",
  "Strawberry": "草莓",
  "Tomato": "番茄",
}

_TERM_ZH = {
  "healthy": "健康",
  "Early blight": "早疫病",
  "Late blight": "晚疫病",
  "Black_rot": "黑腐病",
  "Apple_scab": "疮痂病",
  "Powdery_mildew": "白粉病",
  "Common_rust_": "锈病",
  "Northern_Leaf_Blight": "北方叶枯病",
  "Leaf_Mold": "叶霉病",
  "Septoria_leaf_spot": "斑点病",
  "Target_Spot": "靶斑病",
  "Tomato_Yellow_Leaf_Curl_Virus": "黄化曲叶病毒",
  "Tomato_mosaic_virus": "花叶病毒",
  "Spider_mites Two-spotted_spider_mite": "红蜘蛛",
}

def _localize_general_label(raw_label: str, lang: str) -> str:
  label = raw_label.strip()
  crop = ""
  disease = label

  if "___" in label:
    crop, disease = label.split("___", 1)
  elif ":" in label:
    crop, disease = label.split(":", 1)

  crop = crop.strip()
  disease = disease.strip()

  if lang != "zh":
    return label.replace("___", " / ").replace("_", " ").strip()

  crop_zh = _CROP_ZH.get(crop, crop).strip() if crop else ""
  disease_key = disease.replace(" ", "_")
  disease_zh = _TERM_ZH.get(disease, _TERM_ZH.get(disease_key, disease)).strip()
  if crop_zh and disease_zh:
    return f"{crop_zh} / {disease_zh}"
  return disease_zh or crop_zh or label


PADDY_CLASS_LABELS = [
  "Bacterial Leaf Blight",
  "Bacterial Leaf Streak",
  "Bacterial Panicle Blight",
  "Blast",
  "Brown Spot",
  "Dead Heart",
  "Downy Mildew",
  "Hispa",
  "Normal",
  "Tungro",
]

PADDY_LABEL_DESCRIPTION = [
  {
    "label": "bacterial_leaf_blight",
    "description": "A bacterial infection that causes lesions on paddy leaves.",
    "symptoms": "Yellowing and browning of leaves, water-soaked spots, and leaf curling.",
    "impact": "Severe infection can lead to yield loss due to impaired photosynthesis.",
    "recommended_action": "Apply copper-based bactericides and practice crop rotation.",
  },
  {
    "label": "bacterial_leaf_streak",
    "description": "A bacterial disease that manifests as long, narrow streaks on paddy leaves.",
    "symptoms": "Yellow streaks along the veins of leaves, which eventually turn brown and die.",
    "impact": "Leads to reduced photosynthesis and weaker plants, resulting in lower yields.",
    "recommended_action": "Improve field drainage and use resistant varieties.",
  },
  {
    "label": "bacterial_panicle_blight",
    "description": "A bacterial disease affecting the panicle, leading to poor grain filling.",
    "symptoms": "Browning and blighting of the panicle, poor seed formation.",
    "impact": "Significant yield reduction due to poor grain development.",
    "recommended_action": "Remove infected plants and ensure good field hygiene.",
  },
  {
    "label": "blast",
    "description": "A fungal disease that attacks leaves and panicles, forming spindle-shaped lesions.",
    "symptoms": "Spindle-shaped lesions with brown borders and gray centers on leaves.",
    "impact": "Severe yield losses due to damaged leaf tissue and weakened stems.",
    "recommended_action": "Apply fungicides and use resistant varieties.",
  },
  {
    "label": "brown_spot",
    "description": "A fungal infection that causes brown lesions on leaves.",
    "symptoms": "Small, round to oval brown spots with gray or brown centers.",
    "impact": "Reduced photosynthesis and possible yield loss.",
    "recommended_action": "Apply foliar fungicides and maintain balanced fertilization.",
  },
  {
    "label": "dead_heart",
    "description": "A condition where the central shoot dies, often due to insect damage.",
    "symptoms": "The central shoot dies and turns brown, while surrounding leaves remain green.",
    "impact": "Reduced yield due to stunted plant growth.",
    "recommended_action": "Remove affected plants and manage pests.",
  },
  {
    "label": "downy_mildew",
    "description": "A fungal disease causing downy growth on leaf surface.",
    "symptoms": "White to grayish fungal growth with yellowing and browning.",
    "impact": "Weakened plants, reduced photosynthesis, and yield loss.",
    "recommended_action": "Apply fungicides and avoid overhead irrigation.",
  },
  {
    "label": "hispa",
    "description": "An insect pest that damages leaves, leaving white streaks.",
    "symptoms": "White, linear streaks along leaves.",
    "impact": "Reduced leaf area and yield loss under severe infestations.",
    "recommended_action": "Use insecticides and biological controls.",
  },
  {
    "label": "normal",
    "description": "The paddy plant is healthy with no visible disease symptoms.",
    "symptoms": "None observed.",
    "impact": "No adverse effects on yield.",
    "recommended_action": "Continue standard monitoring and maintenance.",
  },
  {
    "label": "tungro",
    "description": "A viral disease transmitted by leafhoppers, causing stunted growth.",
    "symptoms": "Yellow-orange discoloration of leaves and stunted growth.",
    "impact": "Severe yield loss due to stunted plants and reduced grain production.",
    "recommended_action": "Use resistant varieties and control leafhopper populations.",
  },
]


SUGARCANE_DISEASE_KNOWLEDGE = """
Expert Knowledge for Sugarcane Leaf Diseases:
1. 花叶病 (Mosaic): 
   - Symptoms: 不规则黄绿色或浅黄色纵短条纹，平行于叶脉。条纹有长圆形、卵圆形或条形。新叶基部明显。
   - Impact: 植株矮化，分蘖减少，生长不良，汁液量减少。
   - Actions: 选用抗病品种（如闽糖70-611、桂糖11），及时挖除病株，热水处理种子（52-57℃），防治蚜虫（使用氨基寡糖素、植病灵等）。

2. 白叶病 (White Leaf):
   - Symptoms: 叶片白化，叶质柔软。植株矮缩，茎细，顶部叶片丛生如草苗。
   - Impact: 幼苗发病后一个月左右死亡，严重减产。
   - Actions: 选用抗病品种，避免病区留种。

3. 赤腐病 (Red Rot):
   - Symptoms: 叶片出现不规则褐红色小病斑扩大为条状。茎内部赤红色或暗红色，中间有椭圆形白斑，有酸腐味。
   - Impact: 蔗茎皱缩、粗糙。
   - Actions: 50%多菌灵浇根，70%甲基托布津全株喷施。

4. 黑穗病 (Smut):
   - Symptoms: 梢头长出黑色鞭状物（黑穗）。植株淡绿，茎细，分蘖增多。
   - Impact: 大量蔗苗死亡。
   - Actions: 及时挖除黑穗病株，选无病种蔗。

5. 锈病 (Rust):
   - Symptoms: 叶片淡黄色小斑点变褐色长形病斑，周围有黄色晕环。叶背产生略凸起疤点，散出锈色粉状物。
   - Impact: 叶片枯死，分蘖少，蔗茎变细。
   - Actions: 发病初期使用50%多菌灵或苯菌灵防治。
"""

TOMATO_DISEASE_KNOWLEDGE = """
Expert Knowledge for Tomato Leaf Diseases (based on YOLOv8 dataset categories):
1. 番茄细菌性斑点病 (Bacterial Spot): 引起叶片、茎和果实上的小黑点。
2. 番茄早疫病 (Early Blight): 表现为叶片上带有同心圆环的褐色斑点。
3. 番茄晚疫病 (Late Blight): 引起叶片边缘出现暗绿色水渍状病斑，后期变褐枯死。
4. 番茄叶霉 (Leaf Mold): 叶背出现淡绿色或黄色斑点，后覆盖灰色或紫色霉层。
5. 番茄叶斑病 (Leaf Spot/Septoria): 叶片上出现许多中心为灰色、边缘为黑色的圆形小斑点。
6. 番茄红蜘蛛 (Two-spotted spider mite): 叶面出现细小黄白色斑点，叶背有细网。
7. 番茄目标点 (Target Spot): 圆形病斑，中心有明显同心圆纹路。
8. 番茄黄化卷叶病毒 (Tomato Yellow Leaf Curl Virus): 植株矮化，叶片向上卷曲、发黄。
9. 番茄健康 (Healthy): 无病害迹象。
10. 番茄花叶病毒 (Tomato Mosaic Virus): 叶片出现黄绿相间的花叶症状。
"""

PADDY_DISEASE_KNOWLEDGE = """
Expert Knowledge for Paddy (Rice) Diseases:
1. 细菌性叶斑病 (Bacterial Leaf Streak): 叶片上出现水状斑点，后变为黄褐色长条斑。
2. 褐斑病 (Brown Spot): 叶片上出现圆形或椭圆形褐色斑点，影响光合作用。
3. 叶霉病 (Leaf Smut): 叶片上出现黑色、略隆起的小斑点，后期破裂散出黑粉。
4. 细菌性枯萎病 (Bacterial Leaf Blight): 叶片从边缘开始枯黄，波浪状。
5. 稻瘟病 (Rice Blast): 叶片上出现梭形病斑，中心灰色，边缘褐色。
"""


_general_simple = None
_general_rich = None
_paddy_model = None
_disease_info = None
_supplement_info = None


def _lazy_load():
  global _general_simple, _general_rich, _paddy_model, _disease_info, _supplement_info
  if _general_simple is None and os.path.exists(GENERAL_SIMPLE_MODEL_PATH):
    _general_simple = _load_tflite(GENERAL_SIMPLE_MODEL_PATH)
  if _general_rich is None and os.path.exists(GENERAL_RICH_MODEL_PATH):
    _general_rich = _load_tflite(GENERAL_RICH_MODEL_PATH)
  if _paddy_model is None and os.path.exists(PADDY_MODEL_PATH):
    _paddy_model = load_model(PADDY_MODEL_PATH)
  if _disease_info is None:
    p = os.path.join(DATA_DIR, "disease_info.csv")
    if os.path.exists(p):
      _disease_info = pd.read_csv(p, encoding="cp1252")
  if _supplement_info is None:
    p = os.path.join(DATA_DIR, "supplement_info.csv")
    if os.path.exists(p):
      _supplement_info = pd.read_csv(p, encoding="cp1252")


@app.get("/")
def index():
  return jsonify(
    {
      "service": "disease-api",
      "endpoints": ["/health", "/predict", "/submit", "/submit_paddy", "/submit_sugarcane"],
    }
  )


@app.get("/health")
def health():
  _lazy_load()
  return jsonify(
    {
      "ok": True,
      "models": {
        "general_simple": bool(_general_simple),
        "general_rich": bool(_general_rich),
        "paddy": bool(_paddy_model),
      },
      "data": {
        "disease_info": bool(_disease_info is not None),
        "supplement_info": bool(_supplement_info is not None),
      },
    }
  )


@app.post("/predict")
def general_simple_predict():
  _lazy_load()
  if not _general_simple:
    return jsonify({"error": "general_simple model not found"}), 500

  img, err = _read_image_from_request()
  if err:
    return jsonify({"error": err}), 400

  interpreter, input_details, output_details = _general_simple
  pred = _tflite_predict(interpreter, input_details, output_details, img)
  label = GENERAL_SIMPLE_CLASS_NAMES[pred["index"]] if pred["index"] < len(GENERAL_SIMPLE_CLASS_NAMES) else "Unknown"
  lang = _get_lang()
  localized = _localize_general_label(label, lang)
  top3 = []
  for item in pred.get("top3", []):
    i = int(item.get("index"))
    raw_label = GENERAL_SIMPLE_CLASS_NAMES[i] if i < len(GENERAL_SIMPLE_CLASS_NAMES) else "Unknown"
    top3.append({"prediction": _localize_general_label(raw_label, lang), "raw_label": raw_label, "confidence": item.get("confidence")})

  return jsonify({"prediction": localized, "confidence": pred["confidence"], "raw_label": label, "top3": top3})


@app.post("/submit")
def general_rich_submit():
  _lazy_load()
  if not _general_rich:
    return jsonify({"error": "general_rich model not found"}), 500
  if _disease_info is None or _supplement_info is None:
    return jsonify({"error": "disease info data not found"}), 500

  img, err = _read_image_from_request()
  if err:
    return jsonify({"error": err}), 400

  interpreter, input_details, output_details = _general_rich
  pred = _tflite_predict(interpreter, input_details, output_details, img)
  idx = int(pred["index"])

  if idx not in _disease_info.index or idx not in _supplement_info.index:
    return jsonify({"error": "Invalid prediction index", "pred": idx}), 500

  lang = _get_lang()
  title_en = str(_disease_info["disease_name"][idx])
  title = _localize_general_label(title_en, lang) if lang == "zh" else title_en
  description = str(_disease_info["description"][idx])
  prevent = str(_disease_info["Possible Steps"][idx])
  image_url = str(_disease_info["image_url"][idx])
  supplement_name = str(_supplement_info["supplement name"][idx])
  supplement_image_url = str(_supplement_info["supplement image"][idx])
  supplement_buy_link = str(_supplement_info["buy link"][idx])

  top3 = []
  for item in pred.get("top3", []):
    i = int(item.get("index"))
    if i in _disease_info.index:
      t_en = str(_disease_info["disease_name"][i])
      t_local = _localize_general_label(t_en, lang) if lang == "zh" else t_en
      top3.append({"title": t_local, "title_en": t_en, "pred": i, "confidence": item.get("confidence")})

  return jsonify(
    {
      "title": title,
      "title_en": title_en,
      "desc": description,
      "prevent": prevent,
      "image_url": image_url,
      "pred": idx,
      "confidence": pred["confidence"],
      "top3": top3,
      "sname": supplement_name,
      "simage": supplement_image_url,
      "buy_link": supplement_buy_link,
    }
  )


@app.post("/submit_paddy")
def paddy_submit():
  _lazy_load()
  if not _paddy_model:
    return jsonify({"error": "paddy model not found"}), 500

  img, err = _read_image_from_request()
  if err:
    return jsonify({"error": err}), 400

  variants = [img, ImageOps.mirror(img)]
  preds_list = []
  for v in variants:
    x = _preprocess(v, (256, 256))
    preds_list.append(_paddy_model.predict(x)[0])
  avg = np.mean(np.stack(preds_list, axis=0), axis=0)
  idx = int(np.argmax(avg))
  conf = float(np.max(avg)) * 100.0
  topk = int(min(3, len(avg)))
  top_idx = np.argsort(avg)[::-1][:topk]
  top3 = [{"prediction": PADDY_CLASS_LABELS[int(i)], "confidence": float(avg[int(i)]) * 100.0} for i in top_idx]
  if idx < 0 or idx >= len(PADDY_CLASS_LABELS):
    return jsonify({"error": "Invalid prediction index", "pred": idx}), 500

  lang = _get_lang()
  if lang == "zh":
    # Use the expert knowledge from the dataset for better descriptions
    details = {
      "label": PADDY_LABEL_DESCRIPTION[idx]["label"],
      "description": f"检测到水稻{PADDY_CLASS_LABELS[idx]}迹象。参考数据集知识库：\n{PADDY_DISEASE_KNOWLEDGE.strip()}",
      "symptoms": "请结合叶斑形态、叶色变化、病斑边缘与田间环境综合判断。典型症状包括水状斑点、褐色斑点或黑色隆起。",
      "impact": "若不及时处理，可能影响光合作用与产量，严重时导致植株枯萎。",
      "recommended_action": "建议拍摄多角度清晰图片，结合农技人员建议与田间管理措施。可使用针对性杀菌剂。",
    }
  else:
    details = PADDY_LABEL_DESCRIPTION[idx]

  return jsonify(
    {
      "prediction": PADDY_CLASS_LABELS[idx],
      "confidence": conf,
      "details": details,
      "top3": top3,
    }
  )


@app.post("/submit_ai")
def ai_submit():
  img, err = _read_image_from_request()
  if err:
    return jsonify({"error": err}), 400

  lang = _get_lang()
  crop_hint = request.form.get("crop") or request.args.get("crop") or ""
  
  # Combine knowledge for general AI engine to cover all datasets
  combined_knowledge = TOMATO_DISEASE_KNOWLEDGE + "\n" + PADDY_DISEASE_KNOWLEDGE + "\n" + SUGARCANE_DISEASE_KNOWLEDGE
  try:
    result = _gemini_predict(img, lang, crop_context=combined_knowledge, crop_hint=crop_hint)
    return jsonify(result)
  except Exception as e:
    return jsonify({"error": str(e)}), 500


@app.post("/submit_sugarcane")
def sugarcane_submit():
  img, err = _read_image_from_request()
  if err:
    return jsonify({"error": err}), 400

  lang = _get_lang()
  try:
    # Use AI engine for sugarcane/corn with specific context
    # Sugarcane and Corn often share similar visual symptoms (like rust)
    result = _gemini_predict(img, lang, crop_context=SUGARCANE_DISEASE_KNOWLEDGE, crop_hint="Sugarcane or Corn")
    return jsonify(result)
  except Exception as e:
    description = (
      f"Sugarcane diagnosis failed: {str(e)}. Please provide sugarcane model files or ensure GEMINI_API_KEY is set."
      if lang != "zh"
      else f"甘蔗诊断失败: {str(e)}。请补充模型文件或确保已设置 GEMINI_API_KEY。"
    )
    return jsonify(
      {
        "prediction": "Unknown",
        "confidence": 0.0,
        "details": {
          "label": "Unknown",
          "description": description,
          "symptoms": "N/A",
          "impact": "N/A",
          "recommended_action": "Check API configuration." if lang != "zh" else "检查接口配置。",
        },
      }
    )


if __name__ == "__main__":
  port = int(os.environ.get("PORT", "5005"))
  app.run(host="127.0.0.1", port=port, debug=False)
