package com.framebyframe.exception;

public final class DataPersistenceException extends Exception {
    private final boolean loadFailure;

    public DataPersistenceException(String message, Throwable cause, boolean loadFailure) {
        super(message, cause);
        this.loadFailure = loadFailure;
    }

    public boolean loadFailure() {
        return loadFailure;
    }
}
