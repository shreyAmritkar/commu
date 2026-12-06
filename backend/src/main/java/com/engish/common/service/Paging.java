package com.engish.common.service;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Clamps client-supplied paging values so nobody can ask for page -1 or 10,000 rows at once. */
public final class Paging {
    public static final int MAX_SIZE = 50;

    private Paging() { }

    public static Pageable of(int page, int size, Sort sort) {
        return PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), MAX_SIZE), sort);
    }
}