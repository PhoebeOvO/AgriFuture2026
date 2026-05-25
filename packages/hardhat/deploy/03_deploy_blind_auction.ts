import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const deployBlindAuction: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  await deploy("BlindAuction", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
  });
};

export default deployBlindAuction;

deployBlindAuction.tags = ["BlindAuction"];
