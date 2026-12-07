# AIServiceException.java

`AIServiceException(message, cause)` wraps a provider failure and retains its original cause. The handler sends the supplied message in a 502 response, so the message must be safe to display.
