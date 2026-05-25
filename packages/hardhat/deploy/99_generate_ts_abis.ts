import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import generateTsAbis from "../scripts/generateTsAbis";

/**
 * Generates the TypeScript contract definition file based on the json output of the contract deployment scripts
 * This script should be run last.
 */
const deployGenerateTsAbis: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  await generateTsAbis(hre);
};

export default deployGenerateTsAbis;

deployGenerateTsAbis.tags = ["generateTsAbis"];
deployGenerateTsAbis.runAtTheEnd = true;
