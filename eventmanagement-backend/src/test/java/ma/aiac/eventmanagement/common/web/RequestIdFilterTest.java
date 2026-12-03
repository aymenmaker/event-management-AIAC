package ma.aiac.eventmanagement.common.web;

import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

class RequestIdFilterTest {

    private final RequestIdFilter filter = new RequestIdFilter();

    @Test
    void reusesAWellFormedIncomingRequestId() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(RequestIdFilter.HEADER, "front-1234abcd");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> seenInMdc = new AtomicReference<>();

        filter.doFilter(request, response, new MockFilterChain() {
            @Override
            public void doFilter(jakarta.servlet.ServletRequest req, jakarta.servlet.ServletResponse res) {
                seenInMdc.set(MDC.get(RequestIdFilter.MDC_KEY));
            }
        });

        assertThat(response.getHeader(RequestIdFilter.HEADER)).isEqualTo("front-1234abcd");
        assertThat(seenInMdc.get()).isEqualTo("front-1234abcd");
        assertThat(MDC.get(RequestIdFilter.MDC_KEY)).as("MDC is cleaned after the request").isNull();
    }

    @Test
    void replacesMissingOrUnsafeRequestIds() {
        assertThat(RequestIdFilter.resolveRequestId(null)).hasSize(36);
        assertThat(RequestIdFilter.resolveRequestId("short")).hasSize(36);
        assertThat(RequestIdFilter.resolveRequestId("bad id\r\ninjected-header")).hasSize(36);
    }
}
