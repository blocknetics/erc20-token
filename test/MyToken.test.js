const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MyToken (PURPLE)", function () {
    // ── Shared fixtures ─────────────────────────────────────────
    const TOKEN_NAME = "PURPLE";
    const TOKEN_SYMBOL = "PRPL";
    const INITIAL_SUPPLY = 1_000_000n;
    const DECIMALS = 18n;
    const TOTAL_SUPPLY = INITIAL_SUPPLY * 10n ** DECIMALS;

    let token, owner, addr1, addr2;

    beforeEach(async function () {
        [owner, addr1, addr2] = await ethers.getSigners();
        const MyToken = await ethers.getContractFactory("MyToken");
        token = await MyToken.deploy(INITIAL_SUPPLY);
        await token.waitForDeployment();
    });

    // ═══════════════════════════════════════════════════════════
    //  DEPLOYMENT
    // ═══════════════════════════════════════════════════════════
    describe("Deployment", function () {
        it("should set the correct token name", async function () {
            expect(await token.name()).to.equal(TOKEN_NAME);
        });

        it("should set the correct token symbol", async function () {
            expect(await token.symbol()).to.equal(TOKEN_SYMBOL);
        });

        it("should have 18 decimals", async function () {
            expect(await token.decimals()).to.equal(DECIMALS);
        });

        it("should mint the initial supply to the deployer", async function () {
            expect(await token.totalSupply()).to.equal(TOTAL_SUPPLY);
            expect(await token.balanceOf(owner.address)).to.equal(TOTAL_SUPPLY);
        });

        it("should set the deployer as the owner", async function () {
            expect(await token.owner()).to.equal(owner.address);
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  TRANSFERS
    // ═══════════════════════════════════════════════════════════
    describe("Transfers", function () {
        const AMOUNT = ethers.parseEther("100");

        it("should transfer tokens between accounts", async function () {
            await token.transfer(addr1.address, AMOUNT);

            expect(await token.balanceOf(addr1.address)).to.equal(AMOUNT);
            expect(await token.balanceOf(owner.address)).to.equal(
                TOTAL_SUPPLY - AMOUNT
            );
        });

        it("should emit Transfer event", async function () {
            await expect(token.transfer(addr1.address, AMOUNT))
                .to.emit(token, "Transfer")
                .withArgs(owner.address, addr1.address, AMOUNT);
        });

        it("should revert when sender has insufficient balance", async function () {
            await expect(
                token.connect(addr1).transfer(owner.address, AMOUNT)
            ).to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
        });

        it("should revert transfer to zero address", async function () {
            await expect(
                token.transfer(ethers.ZeroAddress, AMOUNT)
            ).to.be.revertedWithCustomError(token, "ERC20InvalidReceiver");
        });

        it("should handle zero-value transfers", async function () {
            await expect(token.transfer(addr1.address, 0)).to.not.be.reverted;
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  APPROVALS & TRANSFERFROM
    // ═══════════════════════════════════════════════════════════
    describe("Approvals & TransferFrom", function () {
        const AMOUNT = ethers.parseEther("500");
        const TRANSFER_AMOUNT = ethers.parseEther("200");

        it("should approve a spender", async function () {
            await token.approve(addr1.address, AMOUNT);
            expect(await token.allowance(owner.address, addr1.address)).to.equal(
                AMOUNT
            );
        });

        it("should emit Approval event", async function () {
            await expect(token.approve(addr1.address, AMOUNT))
                .to.emit(token, "Approval")
                .withArgs(owner.address, addr1.address, AMOUNT);
        });

        it("should allow transferFrom within allowance", async function () {
            await token.approve(addr1.address, AMOUNT);

            await token
                .connect(addr1)
                .transferFrom(owner.address, addr2.address, TRANSFER_AMOUNT);

            expect(await token.balanceOf(addr2.address)).to.equal(TRANSFER_AMOUNT);
            expect(await token.allowance(owner.address, addr1.address)).to.equal(
                AMOUNT - TRANSFER_AMOUNT
            );
        });

        it("should revert transferFrom exceeding allowance", async function () {
            await token.approve(addr1.address, TRANSFER_AMOUNT);

            await expect(
                token
                    .connect(addr1)
                    .transferFrom(owner.address, addr2.address, AMOUNT)
            ).to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
        });

        it("should allow updating allowance", async function () {
            await token.approve(addr1.address, AMOUNT);
            await token.approve(addr1.address, TRANSFER_AMOUNT);
            expect(await token.allowance(owner.address, addr1.address)).to.equal(
                TRANSFER_AMOUNT
            );
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  MINTING (Owner Only)
    // ═══════════════════════════════════════════════════════════
    describe("Minting", function () {
        const MINT_AMOUNT = ethers.parseEther("5000");

        it("should allow the owner to mint tokens", async function () {
            await token.mint(addr1.address, MINT_AMOUNT);

            expect(await token.balanceOf(addr1.address)).to.equal(MINT_AMOUNT);
            expect(await token.totalSupply()).to.equal(TOTAL_SUPPLY + MINT_AMOUNT);
        });

        it("should revert when a non-owner tries to mint", async function () {
            await expect(
                token.connect(addr1).mint(addr1.address, MINT_AMOUNT)
            ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  BURNING
    // ═══════════════════════════════════════════════════════════
    describe("Burning", function () {
        const BURN_AMOUNT = ethers.parseEther("1000");

        it("should allow a holder to burn their tokens", async function () {
            await token.burn(BURN_AMOUNT);

            expect(await token.balanceOf(owner.address)).to.equal(
                TOTAL_SUPPLY - BURN_AMOUNT
            );
            expect(await token.totalSupply()).to.equal(TOTAL_SUPPLY - BURN_AMOUNT);
        });

        it("should revert when burning more than balance", async function () {
            await expect(
                token.connect(addr1).burn(BURN_AMOUNT)
            ).to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
        });

        it("should allow burnFrom with sufficient allowance", async function () {
            await token.approve(addr1.address, BURN_AMOUNT);
            await token.connect(addr1).burnFrom(owner.address, BURN_AMOUNT);

            expect(await token.balanceOf(owner.address)).to.equal(
                TOTAL_SUPPLY - BURN_AMOUNT
            );
        });

        it("should revert burnFrom without sufficient allowance", async function () {
            await expect(
                token.connect(addr1).burnFrom(owner.address, BURN_AMOUNT)
            ).to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  PERMIT (EIP-2612 Gasless Approvals)
    // ═══════════════════════════════════════════════════════════
    describe("Permit (EIP-2612)", function () {
        const PERMIT_AMOUNT = ethers.parseEther("1000");

        it("should allow gasless approval via permit", async function () {
            const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour
            const nonce = await token.nonces(owner.address);

            // Build the EIP-712 domain
            const domain = {
                name: TOKEN_NAME,
                version: "1",
                chainId: (await ethers.provider.getNetwork()).chainId,
                verifyingContract: await token.getAddress(),
            };

            const types = {
                Permit: [
                    { name: "owner", type: "address" },
                    { name: "spender", type: "address" },
                    { name: "value", type: "uint256" },
                    { name: "nonce", type: "uint256" },
                    { name: "deadline", type: "uint256" },
                ],
            };

            const value = {
                owner: owner.address,
                spender: addr1.address,
                value: PERMIT_AMOUNT,
                nonce: nonce,
                deadline: deadline,
            };

            // Sign typed data
            const signature = await owner.signTypedData(domain, types, value);
            const { v, r, s } = ethers.Signature.from(signature);

            // Execute permit (anyone can submit)
            await token
                .connect(addr2)
                .permit(owner.address, addr1.address, PERMIT_AMOUNT, deadline, v, r, s);

            expect(await token.allowance(owner.address, addr1.address)).to.equal(
                PERMIT_AMOUNT
            );
        });

        it("should revert permit with expired deadline", async function () {
            const deadline = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
            const nonce = await token.nonces(owner.address);

            const domain = {
                name: TOKEN_NAME,
                version: "1",
                chainId: (await ethers.provider.getNetwork()).chainId,
                verifyingContract: await token.getAddress(),
            };

            const types = {
                Permit: [
                    { name: "owner", type: "address" },
                    { name: "spender", type: "address" },
                    { name: "value", type: "uint256" },
                    { name: "nonce", type: "uint256" },
                    { name: "deadline", type: "uint256" },
                ],
            };

            const value = {
                owner: owner.address,
                spender: addr1.address,
                value: PERMIT_AMOUNT,
                nonce: nonce,
                deadline: deadline,
            };

            const signature = await owner.signTypedData(domain, types, value);
            const { v, r, s } = ethers.Signature.from(signature);

            await expect(
                token.permit(
                    owner.address,
                    addr1.address,
                    PERMIT_AMOUNT,
                    deadline,
                    v,
                    r,
                    s
                )
            ).to.be.revertedWithCustomError(token, "ERC2612ExpiredSignature");
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  OWNERSHIP
    // ═══════════════════════════════════════════════════════════
    describe("Ownership", function () {
        it("should allow the owner to transfer ownership", async function () {
            await token.transferOwnership(addr1.address);
            expect(await token.owner()).to.equal(addr1.address);
        });

        it("should allow the owner to renounce ownership", async function () {
            await token.renounceOwnership();
            expect(await token.owner()).to.equal(ethers.ZeroAddress);
        });

        it("should prevent non-owners from transferring ownership", async function () {
            await expect(
                token.connect(addr1).transferOwnership(addr1.address)
            ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
        });
    });
});
