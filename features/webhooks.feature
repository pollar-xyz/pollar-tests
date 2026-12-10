Feature: Signed webhooks
  Pollar signs every event it sends (Standard Webhooks: HMAC-SHA256 over id, timestamp and the raw
  body). A receiver accepts an event only with a valid, fresh signature and handles each event once,
  however many times it is delivered. Needs E2E_WEBHOOK_URL; E2E_WEBHOOK_SECRET for the signed cases.

  Scenario: A correctly signed event is accepted, and a replay of it is handled once
    Given the webhook receiver is configured with its secret
    When an event signed with the receiver's secret is posted
    Then the receiver accepts it as a new event
    When the same event is posted again
    Then the receiver accepts it as a duplicate

  Scenario: A body changed after signing is refused
    Given the webhook receiver is configured with its secret
    When an event signed with the receiver's secret is posted with a changed body
    Then the receiver refuses it with 401 for "signature mismatch"

  Scenario: A signature made with another key is refused
    Given the webhook receiver is configured
    When an event signed with another key is posted
    Then the receiver refuses it with 401 for "signature mismatch"

  Scenario: A stale timestamp is refused
    Given the webhook receiver is configured
    When an event signed 10 minutes ago is posted
    Then the receiver refuses it with 401 for "timestamp"

  Scenario: Pollar delivered the app's events to the receiver
    Given the webhook receiver is configured
    And the evidence app is configured
    Then the app's deliveries to the receiver were delivered
