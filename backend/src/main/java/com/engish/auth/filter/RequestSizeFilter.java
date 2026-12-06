package com.engish.auth.filter;

import com.engish.auth.util.ErrorWriter;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

/** Rejects oversized API bodies early. A 1000-character message is well under 8 KB; admin scenario edits get 32 KB. */
public class RequestSizeFilter extends OncePerRequestFilter {
    private static final long MAX_BYTES = 8 * 1024;
    private static final long MAX_ADMIN_BYTES = 32 * 1024;
    private static final Set<String> BODY_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");
    private final ObjectMapper mapper;

    public RequestSizeFilter(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String path = req.getRequestURI();
        if (BODY_METHODS.contains(req.getMethod()) && path.startsWith("/api/")) {
            long limit = path.startsWith("/api/admin/") ? MAX_ADMIN_BYTES : MAX_BYTES;
            boolean chunked = req.getHeader("Transfer-Encoding") != null;   // unknown length: refuse, browsers send Content-Length
            if (chunked || req.getContentLengthLong() > limit) {
                ErrorWriter.write(mapper, res, 413, "PAYLOAD_TOO_LARGE", "That request is too large.");
                return;
            }
        }
        chain.doFilter(req, res);
    }
}