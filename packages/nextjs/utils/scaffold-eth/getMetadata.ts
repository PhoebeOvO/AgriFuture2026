import type { Metadata } from "next";

const baseUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT || 3000}`;
const titleTemplate = "%s | AgriFuture";
const iconVersion = "20260313";

export const getMetadata = ({
  title,
  description,
  imageRelativePath = "/thumbnail-challenge.png",
}: {
  title: string;
  description: string;
  imageRelativePath?: string;
}): Metadata => {
  const imageUrl = `${baseUrl}${imageRelativePath}`;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: titleTemplate,
    },
    description: description,
    openGraph: {
      title: {
        default: title,
        template: titleTemplate,
      },
      description: description,
      images: [
        {
          url: imageUrl,
        },
      ],
    },
    twitter: {
      title: {
        default: title,
        template: titleTemplate,
      },
      description: description,
      images: [imageUrl],
    },
    icons: {
      icon: [
        {
          url: `/favicon.ico?v=${iconVersion}`,
          sizes: "any",
          type: "image/png",
        },
      ],
      shortcut: [`/favicon.ico?v=${iconVersion}`],
      apple: [
        {
          url: `/app-icon.png?v=${iconVersion}`,
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
  };
};
