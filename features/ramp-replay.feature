Feature: Ramp adapters against recorded provider answers
  Each provider's adapter, the code that runs in production, is driven through deposit and
  withdrawal against answers the provider gave to real calls, recorded and stripped of personal
  data. The SDK API runs it with no call to the provider and nothing written. Where a provider
  stops a flow (its own KYC, an outage, a refused key), passing means the adapter reaches that
  point and reports it the way the platform expects. Needs E2E_RAMP_REPLAY_TOKEN; skipped without it.

  Scenario Outline: <provider> <direction> replays: <outcome>
    Given the ramp replay token is configured
    When the SDK API replays the recorded provider answers
    Then the replay "<id>" passes as a <direction> with <provider>

    Examples:
      | provider | direction  | id                            | outcome                                             |
      | Stereum  | deposit    | stereum-deposit               | the leg completes                                   |
      | Stereum  | withdrawal | stereum-withdrawal            | the leg completes                                   |
      | Anclap   | deposit    | anclap-deposit                | the order reaches Anclap's KYC                      |
      | Anclap   | withdrawal | anclap-withdrawal             | the order reaches Anclap's KYC                      |
      | Abroad   | withdrawal | abroad-withdrawal-unavailable | an outage is reported as retryable                  |
      | Abroad   | withdrawal | abroad-withdrawal-partner     | a refused key is reported as a configuration error  |
