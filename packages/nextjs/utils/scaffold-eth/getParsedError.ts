import { BaseError as BaseViemError, ContractFunctionRevertedError } from "viem";

/**
 * Parses an viem/wagmi error to get a displayable string
 * @param e - error object
 * @returns parsed error string
 */
export const getParsedError = (error: any): string => {
  const parsedError = error?.walk ? error.walk() : error;
  const rawMessage = String(parsedError?.message ?? parsedError?.shortMessage ?? parsedError?.details ?? "");
  if (rawMessage.toLowerCase().includes("signal is aborted")) {
    return "RPC 请求被中断（signal is aborted）。请确认本地 Hardhat 链正在运行、钱包连接到同一网络后重试。 / RPC request was aborted. Ensure local Hardhat chain is running and wallet is on the same network, then retry.";
  }

  if (parsedError instanceof BaseViemError) {
    if (parsedError.details) {
      if (String(parsedError.details).toLowerCase().includes("signal is aborted")) {
        return "RPC 请求被中断（signal is aborted）。请确认本地 Hardhat 链正在运行、钱包连接到同一网络后重试。 / RPC request was aborted. Ensure local Hardhat chain is running and wallet is on the same network, then retry.";
      }
      return parsedError.details;
    }

    if (parsedError.shortMessage) {
      if (
        parsedError instanceof ContractFunctionRevertedError &&
        parsedError.data &&
        parsedError.data.errorName !== "Error"
      ) {
        const customErrorArgs = parsedError.data.args?.toString() ?? "";
        return `${parsedError.shortMessage.replace(/reverted\.$/, "reverted with the following reason:")}\n${
          parsedError.data.errorName
        }(${customErrorArgs})`;
      }

      return parsedError.shortMessage;
    }

    return parsedError.message ?? parsedError.name ?? "An unknown error occurred";
  }

  return parsedError?.message ?? "An unknown error occurred";
};
