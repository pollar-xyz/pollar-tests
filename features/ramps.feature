Feature: End user login with the published SDK
  An end user of a new app logs in with a Stellar wallet through the published SDK.
  The ramp routes are covered against the live providers in ramps-mainnet.feature.

  Scenario: A new wallet logs in with the published SDK
    Given a new app with a publishable key
    When a new Stellar wallet logs in with the SDK
    Then the session is authenticated
