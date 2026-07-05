Feature: Location search

  @smoke @contract
  Scenario: Partial city name returns matches
    When I search for place "partialSearch"
    Then the response status should be 200
    And the response should have enough results for "partialSearch"
    And each result should have the required location fields

  @contract
  Scenario Outline: Known city or town returns a match
    When I search for place "<dataKey>"
    Then the response status should be 200
    And the results should include the place for "<dataKey>"

    Examples:
      | dataKey    |
      | berlin     |
      | chamonix   |
      | manchester |

  @contract
  Scenario: Search is not case sensitive
    When I search for place "berlinLowercase"
    Then the response status should be 200
    And the results should include the place for "berlinLowercase"
    When I search for place "berlin"
    Then the response status should be 200
    And the results should include the place for "berlin"

  @contract
  Scenario: Partial name puts the closest match first
    When I search for place "partialSearch"
    Then the response status should be 200
    And the first result should match the search for "partialSearch"

  @contract
  Scenario: Misspelled city name returns no results
    When I search with invalid input "misspelledCity"
    Then the response status should match expected error for "misspelledCity"
    And the response should have a message

  @validation
  Scenario: Single character search is rejected
    When I search with invalid input "singleCharacterSearch"
    Then the response status should match expected error for "singleCharacterSearch"
    And the response should have a message

  @validation
  Scenario: Empty search is rejected
    When I search with invalid input "blankSearch"
    Then the response status should match expected error for "blankSearch"
    And the response should have a message
