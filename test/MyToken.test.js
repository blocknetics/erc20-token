const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MyToken (PURPLE)", function () {
    // ── Shared fixtures ─────────────────────────────────────────
    const TOKEN_NAME = "PURPLE";
    const TOKEN_SYMBOL = "PRPL";
    const INITIAL_SUPPLY = 1_000_000n;
    const DECIMALS = 18n;
    const TOTAL_SUPPLY = INITIAL_SUPPLY * 10n ** DECIMALS;
    const MAX_SUPPLY = 10_000_000n * 10n ** DECIMALS;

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

    // ═══════════════════════════════════════════════════════════
    //  SUPPLY CAP (Security)
    // ═══════════════════════════════════════════════════════════
    describe("Supply Cap", function () {
        it("should expose the correct cap value", async function () {
            expect(await token.cap()).to.equal(MAX_SUPPLY);
        });

        it("should allow minting up to the cap", async function () {
            const remaining = MAX_SUPPLY - TOTAL_SUPPLY;
            await token.mint(addr1.address, remaining);
            expect(await token.totalSupply()).to.equal(MAX_SUPPLY);
        });

        it("should revert minting that exceeds the cap", async function () {
            const remaining = MAX_SUPPLY - TOTAL_SUPPLY;
            await expect(
                token.mint(addr1.address, remaining + 1n)
            ).to.be.revertedWithCustomError(token, "ERC20ExceededCap");
        });

        it("should reject multi-mint that exceeds cap cumulatively", async function () {
            const halfRemaining = (MAX_SUPPLY - TOTAL_SUPPLY) / 2n;
            await token.mint(addr1.address, halfRemaining);
            await token.mint(addr2.address, halfRemaining);

            // The remaining capacity is now 0 or 1 — next mint of any amount should fail
            await expect(
                token.mint(addr1.address, ethers.parseEther("1"))
            ).to.be.revertedWithCustomError(token, "ERC20ExceededCap");
        });

        it("should allow minting after burning (freed capacity)", async function () {
            // Mint to cap
            const remaining = MAX_SUPPLY - TOTAL_SUPPLY;
            await token.mint(addr1.address, remaining);
            expect(await token.totalSupply()).to.equal(MAX_SUPPLY);

            // Burn some tokens
            const burnAmount = ethers.parseEther("1000");
            await token.burn(burnAmount);

            // Now we can mint up to the burned amount again
            await token.mint(addr1.address, burnAmount);
            expect(await token.totalSupply()).to.equal(MAX_SUPPLY);
        });

        it("should revert deployment if initial supply exceeds cap", async function () {
            const MyToken = await ethers.getContractFactory("MyToken");
            // 11 million > 10 million cap
            await expect(
                MyToken.deploy(11_000_000n)
            ).to.be.revertedWithCustomError(token, "ERC20ExceededCap");
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  PAUSABLE (Emergency Stop)
    // ═══════════════════════════════════════════════════════════
    describe("Pausable", function () {
        it("should start unpaused", async function () {
            expect(await token.paused()).to.equal(false);
        });

        it("should allow the owner to pause", async function () {
            await token.pause();
            expect(await token.paused()).to.equal(true);
        });

        it("should allow the owner to unpause", async function () {
            await token.pause();
            await token.unpause();
            expect(await token.paused()).to.equal(false);
        });

        it("should emit Paused and Unpaused events", async function () {
            await expect(token.pause())
                .to.emit(token, "Paused")
                .withArgs(owner.address);

            await expect(token.unpause())
                .to.emit(token, "Unpaused")
                .withArgs(owner.address);
        });

        it("should block transfers when paused", async function () {
            await token.pause();
            await expect(
                token.transfer(addr1.address, ethers.parseEther("100"))
            ).to.be.revertedWithCustomError(token, "EnforcedPause");
        });

        it("should block transferFrom when paused", async function () {
            await token.approve(addr1.address, ethers.parseEther("100"));
            await token.pause();
            await expect(
                token.connect(addr1).transferFrom(owner.address, addr2.address, ethers.parseEther("50"))
            ).to.be.revertedWithCustomError(token, "EnforcedPause");
        });

        it("should block burn when paused", async function () {
            await token.pause();
            await expect(
                token.burn(ethers.parseEther("100"))
            ).to.be.revertedWithCustomError(token, "EnforcedPause");
        });

        it("should block minting when paused", async function () {
            await token.pause();
            await expect(
                token.mint(addr1.address, ethers.parseEther("100"))
            ).to.be.revertedWithCustomError(token, "EnforcedPause");
        });

        it("should resume all operations after unpause", async function () {
            await token.pause();
            await token.unpause();

            // All operations should work normally
            await expect(token.transfer(addr1.address, ethers.parseEther("100"))).to.not.be.reverted;
            await expect(token.mint(addr1.address, ethers.parseEther("100"))).to.not.be.reverted;
            await expect(token.burn(ethers.parseEther("100"))).to.not.be.reverted;
        });

        it("should revert if non-owner tries to pause", async function () {
            await expect(
                token.connect(addr1).pause()
            ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
        });

        it("should revert if non-owner tries to unpause", async function () {
            await token.pause();
            await expect(
                token.connect(addr1).unpause()
            ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  MINT SAFEGUARDS
    // ═══════════════════════════════════════════════════════════
    describe("Mint Safeguards", function () {
        it("should revert minting to the zero address", async function () {
            await expect(
                token.mint(ethers.ZeroAddress, ethers.parseEther("100"))
            ).to.be.revertedWithCustomError(token, "MintToZeroAddress");
        });

        it("should handle zero-amount mint without error", async function () {
            await expect(token.mint(addr1.address, 0)).to.not.be.reverted;
            expect(await token.totalSupply()).to.equal(TOTAL_SUPPLY);
        });

        it("should handle minting 1 wei (smallest unit)", async function () {
            await token.mint(addr1.address, 1);
            expect(await token.balanceOf(addr1.address)).to.equal(1);
        });
    });

    // ═══════════════════════════════════════════════════════════
    //  EDGE CASES & ATTACK VECTORS
    // ═══════════════════════════════════════════════════════════
    describe("Edge Cases & Attack Vectors", function () {
        it("should handle self-transfer without changing balance", async function () {
            const balanceBefore = await token.balanceOf(owner.address);
            await token.transfer(owner.address, ethers.parseEther("100"));
            expect(await token.balanceOf(owner.address)).to.equal(balanceBefore);
        });

        it("should handle max uint256 approval", async function () {
            const MAX_UINT256 = ethers.MaxUint256;
            await token.approve(addr1.address, MAX_UINT256);
            expect(await token.allowance(owner.address, addr1.address)).to.equal(MAX_UINT256);

            // With max approval, transferFrom should not decrease allowance (ERC20 behavior)
            await token.connect(addr1).transferFrom(owner.address, addr2.address, ethers.parseEther("100"));
            expect(await token.allowance(owner.address, addr1.address)).to.equal(MAX_UINT256);
        });

        it("should increment nonce after permit to prevent replay", async function () {
            const deadline = Math.floor(Date.now() / 1000) + 3600;
            const nonceBefore = await token.nonces(owner.address);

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
                value: ethers.parseEther("100"),
                nonce: nonceBefore,
                deadline: deadline,
            };

            const signature = await owner.signTypedData(domain, types, value);
            const { v, r, s } = ethers.Signature.from(signature);

            await token.permit(owner.address, addr1.address, ethers.parseEther("100"), deadline, v, r, s);

            // Nonce should have incremented
            expect(await token.nonces(owner.address)).to.equal(nonceBefore + 1n);

            // Replay with same signature should fail (wrong nonce)
            await expect(
                token.permit(owner.address, addr1.address, ethers.parseEther("100"), deadline, v, r, s)
            ).to.be.revertedWithCustomError(token, "ERC2612InvalidSigner");
        });

        it("should reject permit from wrong signer", async function () {
            const deadline = Math.floor(Date.now() / 1000) + 3600;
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
                value: ethers.parseEther("100"),
                nonce: nonce,
                deadline: deadline,
            };

            // addr1 signs instead of owner — should be rejected
            const signature = await addr1.signTypedData(domain, types, value);
            const { v, r, s } = ethers.Signature.from(signature);

            await expect(
                token.permit(owner.address, addr1.address, ethers.parseEther("100"), deadline, v, r, s)
            ).to.be.revertedWithCustomError(token, "ERC2612InvalidSigner");
        });

        it("should block minting after ownership is renounced", async function () {
            await token.renounceOwnership();
            await expect(
                token.mint(addr1.address, ethers.parseEther("1000"))
            ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
        });

        it("should block pausing after ownership is renounced", async function () {
            await token.renounceOwnership();
            await expect(
                token.pause()
            ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
        });

        it("should safely handle the approve-then-change attack pattern", async function () {
            // Classic ERC-20 double-spend concern:
            // Owner approves 100, then wants to change to 50.
            // Spender could front-run and spend 100, then get 50 more.
            // Mitigation: reset to 0 first, then set new value.
            const amount1 = ethers.parseEther("100");
            const amount2 = ethers.parseEther("50");

            await token.approve(addr1.address, amount1);

            // Safe pattern: reset to 0, then set new allowance
            await token.approve(addr1.address, 0);
            expect(await token.allowance(owner.address, addr1.address)).to.equal(0);

            await token.approve(addr1.address, amount2);
            expect(await token.allowance(owner.address, addr1.address)).to.equal(amount2);
        });

        it("should handle transfer of entire balance", async function () {
            await token.transfer(addr1.address, TOTAL_SUPPLY);
            expect(await token.balanceOf(owner.address)).to.equal(0);
            expect(await token.balanceOf(addr1.address)).to.equal(TOTAL_SUPPLY);
        });

        it("should allow approve when paused (approve doesn't transfer)", async function () {
            await token.pause();
            // Approvals can still be set even when paused (standard OZ behavior)
            // Note: this is expected because _update is not called during approve
            await expect(
                token.approve(addr1.address, ethers.parseEther("100"))
            ).to.not.be.reverted;
        });
    });
});
