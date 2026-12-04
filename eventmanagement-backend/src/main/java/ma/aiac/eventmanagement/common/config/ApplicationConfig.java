package ma.aiac.eventmanagement.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.web.config.PageableHandlerMethodArgumentResolverCustomizer;

import java.time.Clock;

@Configuration
public class ApplicationConfig {

    /** Largest page a client may request; larger {@code size} values are clamped. */
    public static final int MAX_PAGE_SIZE = 100;

    @Bean
    public Clock applicationClock() {
        return Clock.systemDefaultZone();
    }

    /**
     * Spring's default cap is 2000 rows per page, which lets any client force
     * large queries. The frontend never asks for more than {@value #MAX_PAGE_SIZE}.
     */
    @Bean
    public PageableHandlerMethodArgumentResolverCustomizer pageableCustomizer() {
        return resolver -> resolver.setMaxPageSize(MAX_PAGE_SIZE);
    }
}
