package com.framebyframe.exception;

public final class AIServiceException extends Exception {
    // The message identifies the failed operation and is safe to send to the client.
    public AIServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}
