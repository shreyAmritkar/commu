// DeleteAccountRequest.java
package com.engish.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeleteAccountRequest(
    @NotBlank(message = "Password is required") 
    @Size(max = 72) 
    String password) {
}