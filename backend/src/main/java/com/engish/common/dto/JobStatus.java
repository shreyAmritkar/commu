package com.engish.common.dto;

public enum JobStatus {
    PENDING, RUNNING, DONE, FAILED;

    public boolean isActive() {
        return this == PENDING || this == RUNNING;
    }
}