# InvalidInputException.java

`InvalidInputException(message)` describes rejected input. `InvalidInputException(message, cause)` also retains the underlying error, such as Jackson failing to parse JSON. The handler sends the message in a 400 response.
