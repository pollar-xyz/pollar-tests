Feature: Ramp quotes on mainnet
  Every country the live app offers has routes the quote API reaches, in both directions. A new
  wallet has no KYC, so a route that asks for verification (or a trustline, or recovery) first
  counts as reachable; a priced quote counts too. A quote moves no money: no order is created
  here. Needs E2E_MAINNET_API_KEY; skipped without it.

  Scenario Outline: The ramps quote <directions> in <country> on mainnet
    Given a new Stellar wallet is logged in to the mainnet app
    When the user lists the ramp countries
    Then "<country>" is among the ramp countries
    And the ramps quote <directions> in "<country>" for <amount>

    Examples:
      | country | directions         | amount |
      | AR      | onramp and offramp | 20000  |
      | BO      | onramp and offramp | 100    |
      | BR      | onramp and offramp | 100    |
