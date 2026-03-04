// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MyToken (PURPLE)
 * @author ERC-20 Token Project
 * @notice A feature-rich ERC-20 token with burn, permit, and owner-controlled minting.
 *
 * Features:
 *   - ERC20:         Standard fungible token (transfer, approve, transferFrom)
 *   - ERC20Burnable: Token holders can destroy their own tokens
 *   - ERC20Permit:   Gasless approvals via EIP-2612 signatures
 *   - Ownable:       Only the contract owner can mint new tokens
 */
contract MyToken is ERC20, ERC20Burnable, ERC20Permit, Ownable {
    /**
     * @notice Deploy the token and mint the initial supply to the deployer.
     * @param initialSupply The number of whole tokens to mint (will be scaled by decimals).
     */
    constructor(
        uint256 initialSupply
    ) ERC20("PURPLE", "PRPL") ERC20Permit("PURPLE") Ownable(msg.sender) {
        _mint(msg.sender, initialSupply * 10 ** decimals());
    }

    /**
     * @notice Mint new tokens. Restricted to the contract owner.
     * @param to      The address that will receive the minted tokens.
     * @param amount  The amount of tokens to mint (in smallest unit, i.e. wei).
     */
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}
