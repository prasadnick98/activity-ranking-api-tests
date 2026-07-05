Feature: Activity ranking

  @smoke @contract
  Scenario: Manchester returns a full week of ranked activities
    When I request rankings for "manchester"
    Then the response status should be 200
    And the ranking response should match the contract

  @contract
  Scenario: Each activity has suitability and weather reasoning
    When I request rankings for "manchester"
    Then the response status should be 200
    And each activity should have valid suitability and reasoning

  @validation
  Scenario: Rankings without a location are rejected
    When I request rankings with invalid input "blankSearch"
    Then the response status should match expected error for "blankSearch"
    And the response should have a message

  @contract
  Scenario: Unknown location id returns not found
    When I request rankings with invalid input "outdatedLocationId"
    Then the response status should match expected error for "outdatedLocationId"
    And the response should have a message
    And the error response should only contain a message field

  @validation
  Scenario: Non-numeric location id is rejected
    When I request rankings with invalid input "tamperedLocationId"
    Then the response status should match expected error for "tamperedLocationId"
    And the response should have a message

  @business
  Scenario: Skiing ranks well in Chamonix on snowy days
    When I request rankings for "chamonix"
    Then the response status should be 200
    And skiing should rank well on snowy days

  @business
  Scenario: Skiing ranks poorly in Manchester on warm days
    When I request rankings for "manchester"
    Then the response status should be 200
    And skiing should rank poorly on warm days

  @business
  Scenario: Surfing ranks well on windy days
    When I request rankings for "manchester"
    Then the response status should be 200
    And surfing should rank well on windy days

  @business
  Scenario: Outdoor sightseeing ranks well on clear days
    When I request rankings for "manchester"
    Then the response status should be 200
    And outdoor sightseeing should rank well on clear days

  @business
  Scenario: Indoor sightseeing ranks well when rain is forecast
    When I request rankings for "manchester"
    Then the response status should be 200
    And indoor sightseeing should rank well on rainy days

  @business
  Scenario: Top activity changes across the week
    When I request rankings for "manchester"
    Then the response status should be 200
    And rankings should differ across at least two days

  @smoke @e2e
  Scenario: Search Manchester then view weekly rankings
    When I search for place "e2ePlace"
    Then the response status should be 200
    When I request rankings for the first search result
    Then the response status should be 200
    And the response should contain 7 days of activities

  @contract
  Scenario Outline: Weekly rankings for different destinations
    When I request rankings for "<dataKey>"
    Then the response status should be 200
    And the response should contain 7 days of activities

    Examples:
      | dataKey    |
      | manchester |
      | berlin     |
      | chamonix   |
