// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Capped.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MyToken (PURPLE)
 * @author ERC-20 Token Project
 * @notice A production-grade ERC-20 token with security hardening.
 *
 * Features:
 *   - ERC20:         Standard fungible token (transfer, approve, transferFrom)
 *   - ERC20Burnable: Token holders can destroy their own tokens
 *   - ERC20Capped:   Hard cap on total supply to prevent unbounded inflation
 *   - ERC20Pausable: Owner can pause all transfers in an emergency
 *   - ERC20Permit:   Gasless approvals via EIP-2612 signatures
 *   - Ownable:       Only the contract owner can mint new tokens
 *
 * Security:
 *   - Supply capped at 10,000,000 PRPL
 *   - Minting rejects the zero address to prevent accidental burns
 *   - Pausable to halt operations during an emergency
 */
contract MyToken is ERC20, ERC20Burnable, ERC20Capped, ERC20Pausable, ERC20Permit, Ownable {
    /// @notice Maximum supply: 10 million PRPL tokens.
    uint256 public constant MAX_SUPPLY = 10_000_000 * 10 ** 18;

    /// @dev Custom error for minting to the zero address.
    error MintToZeroAddress();

    /**
     * @notice Deploy the token and mint the initial supply to the deployer.
     * @param initialSupply The number of whole tokens to mint (will be scaled by decimals).
     */
    constructor(
        uint256 initialSupply
    )
        ERC20("PURPLE", "PRPL")
        ERC20Capped(MAX_SUPPLY)
        ERC20Permit("PURPLE")
        Ownable(msg.sender)
    {
        _mint(msg.sender, initialSupply * 10 ** decimals());
    }

    /**
     * @notice Mint new tokens. Restricted to the contract owner.
     * @param to      The address that will receive the minted tokens.
     * @param amount  The amount of tokens to mint (in smallest unit, i.e. wei).
     */
    function mint(address to, uint256 amount) public onlyOwner {
        if (to == address(0)) revert MintToZeroAddress();
        _mint(to, amount);
    }

    /**
     * @notice Pause all token transfers. Only callable by the owner.
     */
    function pause() public onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause all token transfers. Only callable by the owner.
     */
    function unpause() public onlyOwner {
        _unpause();
    }

    // ═══════════════════════════════════════════════════════════════
    //  OVERRIDES — required by Solidity for diamond inheritance
    // ═══════════════════════════════════════════════════════════════

    /**
     * @dev Internal hook that enforces both the supply cap and pause state.
     */
    function _update(
        address from,
        address to,
        uint256 value
    ) internal override(ERC20, ERC20Capped, ERC20Pausable) {
        super._update(from, to, value);
    }
}
