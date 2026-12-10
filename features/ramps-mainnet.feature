Feature: Ramp quotes on mainnet
  The live ramp providers quote real routes to USDC on Stellar, in every country the app offers.
  A quote moves no money: no order is created here. Needs E2E_MAINNET_API_KEY; skipped without it.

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
