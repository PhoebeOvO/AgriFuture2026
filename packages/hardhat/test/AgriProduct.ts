import { ethers } from "hardhat";
import { expect } from "chai";

describe("AgriProduct", function () {
  it("mints to any address and writes creation trace log", async function () {
    const [deployer, alice] = await ethers.getSigners();
    const AgriProduct = await ethers.getContractFactory("AgriProduct");
    const agriProduct = await AgriProduct.deploy();
    await agriProduct.waitForDeployment();

    const mintTx = await agriProduct.mintProduct(
      alice.address,
      "ipfs://example",
      "Wuchang Rice",
      "20261001-A",
      "Heilongjiang",
      BigInt(Math.floor(Date.now() / 1000)),
      "Grain",
    );
    const receipt = await mintTx.wait();
    expect(receipt?.status).to.equal(1);

    expect(await agriProduct.ownerOf(1n)).to.equal(alice.address);
    const logs = await agriProduct.getTraceLogs(1n);
    expect(logs.length).to.equal(1);
    expect(logs[0].action).to.equal("Creation");

    await expect(
      agriProduct.connect(deployer).addTraceLog(1n, "X", "Y", "Z", "K"),
    ).to.be.revertedWith("Not token owner");
  });
});

