Feature: Settled ramp orders reconcile with the chain
  Orders completed on mainnet, one per direction and provider, read through the dashboard API:
  every leg settled, each provider leg carries the partner's reference, and every Stellar
  transaction of the order succeeded on Stellar mainnet. Needs E2E_EVIDENCE_APP_ID.

  Scenario Outline: The <what> order <order> is completed and reconciled
    Given the evidence app is configured
    When the dashboard API returns the ramp order "<order>"
    Then the order is a completed <direction>
    And every leg of the order is completed
    And every provider leg carries the partner's reference
    And every Stellar transaction of the order succeeded on Stellar mainnet

    Examples:
      | what                       | order                     | direction |
      | BOB deposit by bank QR     | cmwqf6iif00130iph8hl2jhbd | ONRAMP    |
      | BOB deposit by bank QR     | cmx544bzq00hi0iqnl9mfh30j | ONRAMP    |
      | BOB withdrawal to the bank | cmx53k8tb00eu0inptdwep568 | OFFRAMP   |
