package com.ajaxjs.dataservice.fastcrud;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FastCrudServiceTest {
    @Test
    void groupsLikeValuesWithOrEvenWhenFieldsUseAnd() {
        Map<String, String[]> params = new LinkedHashMap<>();
        params.put("ql_name", new String[]{"Alice", " ", " Bob "});
        params.put("q_age", new String[]{"18"});

        assertEquals(" AND ((name LIKE '%Alice%' OR name LIKE '%Bob%') AND age = '18')", where(params, "and"));
    }

    @Test
    void ignoresBlankFiltersWithoutBroadeningAnOrQuery() {
        assertEquals(" AND (age = '18')", where(Map.of(
                "q_age", new String[]{"18", ""},
                "ql_name", new String[]{"", " \t "},
                "q_city", new String[]{" "}
        ), null));
    }

    @Test
    void returnsNoConditionForEmptyValuesOrFieldNames() {
        assertEquals("", where(Map.of(
                "q_age", new String[0],
                "ql_name", new String[]{null, ""},
                "q_", new String[]{"18"},
                "ql_", new String[]{"Alice"}
        ), null));
    }

    @Test
    void keepsInForMultipleExactValuesAndLikeForOneSearchValue() {
        Map<String, String[]> params = new LinkedHashMap<>();
        params.put("q_age", new String[]{"18", "", "21"});
        params.put("ql_name", new String[]{"", "Alice"});

        assertEquals(" AND (age IN ('18','21') OR name LIKE '%Alice%')", where(params, null));
    }

    @Test
    void mergesExtraFiltersWithoutModifyingRequestParameters() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        Map<String, String[]> params = Map.of("q_age", new String[]{"18"});
        Map<String, String[]> extraFilters = new LinkedHashMap<>();
        extraFilters.put("q_age", new String[]{"21"});
        extraFilters.put("q_city", new String[]{"Paris"});
        when(request.getParameterMap()).thenReturn(params);
        when(request.getAttribute(FastCrudService.SQL_WHERE_CLAUSE)).thenReturn(extraFilters);
        when(request.getParameter("lo")).thenReturn("and");

        assertEquals(" AND (age = '21' AND city = 'Paris')", FastCrudService.getWhereClause(request));
        assertEquals("18", params.get("q_age")[0]);
        assertEquals(1, params.size());
    }

    private static String where(Map<String, String[]> params, String logic) {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getParameterMap()).thenReturn(params);
        when(request.getParameter("lo")).thenReturn(logic);

        return FastCrudService.getWhereClause(request);
    }
}
