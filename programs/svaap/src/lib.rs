use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("4TP1AUZowHwJ3q6cEg12nbKUMqrm9SG9MPo4HjDV6WPN");

#[program]
pub mod svaap {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        // init vault metadata
        let vault = &mut ctx.accounts.vault;
        vault.owner = ctx.accounts.owner.key();
        vault.balance = 0;
        vault.vault_bump = ctx.bumps.vault;
        vault.vault_sol_bump = ctx.bumps.vault_sol;

        // Manually create the SOL vault PDA (system-owned, space=0)
        // Anchor 0.31 cannot `init` a SystemAccount directly. :contentReference[oaicite:1]{index=1}
        // if ctx.accounts.vault_sol.lamports() == 0 {
        //     let rent_lamports = ctx.accounts.rent.minimum_balance(0);

        //     let owner_key = ctx.accounts.owner.key();
        //     let bump = ctx.bumps.vault_sol;

        //     let seed = &[b"vault-sol".as_ref(), owner_key.as_ref(), &[bump][..]];
        //     let signer_seeds: &[&[&[u8]]] = &[&seed[..]];

        //     let cpi_ctx = CpiContext::new_with_signer(
        //         ctx.accounts.system_program.to_account_info(),
        //         system_program::CreateAccount {
        //             from: ctx.accounts.owner.to_account_info(),
        //             to: ctx.accounts.vault_sol.to_account_info(),
        //         },
        //         signer_seeds,
        //     );

        //     system_program::create_account(cpi_ctx, rent_lamports, 0, &system_program::ID)?;
        // }


let is_uninitialized = ctx.accounts.vault_sol.lamports() == 0;

if is_uninitialized {
    let rent_lamports = ctx.accounts.rent.minimum_balance(0);

    let owner_key = ctx.accounts.owner.key();
    let bump = ctx.bumps.vault_sol;

    let seeds = [
        b"vault-sol".as_ref(),
        owner_key.as_ref(),
        &[bump][..],
    ];
    let signer_seeds: &[&[&[u8]]] = &[&seeds[..]];

    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.system_program.to_account_info(),
        system_program::CreateAccount {
            from: ctx.accounts.owner.to_account_info(),
            to: ctx.accounts.vault_sol.to_account_info(),
        },
        signer_seeds,
    );

    system_program::create_account(cpi_ctx, rent_lamports, 0, &system_program::ID)?;
} else {
    require!(
        ctx.accounts.vault_sol.owner == &system_program::ID,
        VaultError::InvalidVaultSolOwner
    );
    require!(
        ctx.accounts.vault_sol.data_is_empty(),
        VaultError::InvalidVaultSolData
    );
}









        Ok(())
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.owner.to_account_info(),
                to: ctx.accounts.vault_sol.to_account_info(),
            },
        );
        system_program::transfer(cpi_ctx, amount)?;

        let vault = &mut ctx.accounts.vault;
        vault.balance = vault
            .balance
            .checked_add(amount)
            .ok_or(VaultError::MathOverflow)?;

        Ok(())
    }

    pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::InvalidAmount);

        let vault = &mut ctx.accounts.vault;
        require!(vault.balance >= amount, VaultError::InsufficientFunds);

        let owner_key = ctx.accounts.owner.key();
        let bump = vault.vault_sol_bump;

        let seed = &[b"vault-sol".as_ref(), owner_key.as_ref(), &[bump][..]];
        let signer_seeds: &[&[&[u8]]] = &[&seed[..]];

        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.vault_sol.to_account_info(),
                to: ctx.accounts.owner.to_account_info(),
            },
            signer_seeds,
        );
        system_program::transfer(cpi_ctx, amount)?;

        vault.balance = vault
            .balance
            .checked_sub(amount)
            .ok_or(VaultError::Underflow)?;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        init,
        payer = owner,
        space = 8 + Vault::INIT_SPACE,
        seeds = [b"vault", owner.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        seeds = [b"vault-sol", owner.key().as_ref()],
        bump
    )]
    pub vault_sol: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        mut,
        seeds = [b"vault", owner.key().as_ref()],
        bump,
        has_one = owner
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        seeds = [b"vault-sol", owner.key().as_ref()],
        bump,
        constraint = vault_sol.owner == &system_program::ID @ VaultError::InvalidVaultSolOwner,
        constraint = vault_sol.data_is_empty() @ VaultError::InvalidVaultSolData
    )]
    pub vault_sol: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        mut,
        seeds = [b"vault", owner.key().as_ref()],
        bump,
        has_one = owner
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        seeds = [b"vault-sol", owner.key().as_ref()],
        bump,
        constraint = vault_sol.owner == &system_program::ID @ VaultError::InvalidVaultSolOwner,
        constraint = vault_sol.data_is_empty() @ VaultError::InvalidVaultSolData
    )]
    pub vault_sol: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub owner: Pubkey,
    pub balance: u64,
    pub vault_bump: u8,
    pub vault_sol_bump: u8,
}

#[error_code]
pub enum VaultError {
    #[msg("Invalid amount")]
    InvalidAmount,
    #[msg("Insufficient funds")]
    InsufficientFunds,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Underflow")]
    Underflow,
    #[msg("Vault SOL PDA must be system-owned")]
    InvalidVaultSolOwner,
    #[msg("Vault SOL PDA must have no data")]
    InvalidVaultSolData,
}