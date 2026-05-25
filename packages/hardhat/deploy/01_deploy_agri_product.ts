import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import { Contract } from "ethers";

const deployAgriProduct: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  await deploy("AgriProduct", {
    from: deployer,
    // Contract constructor arguments
    args: [],
    log: true,
    autoMine: true,
  });

  const agriProduct = await hre.ethers.getContract<Contract>("AgriProduct", deployer);
  console.log("👋 AgriProduct deployed at:", await agriProduct.getAddress());
};

export default deployAgriProduct;

deployAgriProduct.tags = ["AgriProduct"];
