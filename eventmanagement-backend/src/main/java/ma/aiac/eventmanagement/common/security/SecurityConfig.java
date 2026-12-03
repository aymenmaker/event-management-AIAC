package ma.aiac.eventmanagement.common.security;

import ma.aiac.eventmanagement.common.api.ApiRoutes;
import ma.aiac.eventmanagement.common.web.RequestIdFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] PUBLIC_DOCUMENTATION = {
            "/v3/api-docs",
            "/v3/api-docs/**",
            "/swagger-ui.html",
            "/swagger-ui/**"
    };

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestSecurityExceptionHandler securityExceptionHandler;
    private final CorsProperties corsProperties;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            RestSecurityExceptionHandler securityExceptionHandler,
            CorsProperties corsProperties
    ) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.securityExceptionHandler = securityExceptionHandler;
        this.corsProperties = corsProperties;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(securityExceptionHandler)
                        .accessDeniedHandler(securityExceptionHandler)
                )
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, PUBLIC_DOCUMENTATION).permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**", "/actuator/info")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST,
                                ApiRoutes.AUTH + "/register",
                                ApiRoutes.AUTH + "/login"
                        ).permitAll()

                        .requestMatchers(ApiRoutes.ADMIN_USERS + "/**").hasRole("ADMIN")
                        .requestMatchers(ApiRoutes.ADMIN_DASHBOARD + "/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET,
                                ApiRoutes.ROOMS,
                                ApiRoutes.ROOMS + "/**"
                        ).hasAnyRole("ADMIN", "MEMBER")
                        .requestMatchers(HttpMethod.POST, ApiRoutes.ROOMS).hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, ApiRoutes.ROOMS + "/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, ApiRoutes.ROOMS + "/**").hasRole("ADMIN")

                        .requestMatchers(HttpMethod.POST, ApiRoutes.RESERVATIONS).hasRole("MEMBER")
                        .requestMatchers(HttpMethod.GET, ApiRoutes.RESERVATIONS + "/my").hasRole("MEMBER")
                        .requestMatchers(HttpMethod.GET, ApiRoutes.RESERVATIONS).hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, ApiRoutes.RESERVATIONS + "/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                ApiRoutes.RESERVATIONS + "/*/decision"
                        ).hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET,
                                ApiRoutes.EVENTS,
                                ApiRoutes.EVENTS + "/**"
                        ).hasAnyRole("ADMIN", "MEMBER")
                        .requestMatchers(HttpMethod.PUT,
                                ApiRoutes.EVENTS + "/*/cancel"
                        ).hasAnyRole("ADMIN", "MEMBER")

                        .requestMatchers(HttpMethod.POST,
                                ApiRoutes.PARTICIPATIONS + "/events/*"
                        ).hasRole("MEMBER")
                        .requestMatchers(HttpMethod.GET,
                                ApiRoutes.PARTICIPATIONS + "/my"
                        ).hasRole("MEMBER")
                        .requestMatchers(HttpMethod.GET, ApiRoutes.PARTICIPATIONS).hasRole("ADMIN")

                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(corsProperties.allowedOrigins());
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", RequestIdFilter.HEADER));
        configuration.setExposedHeaders(List.of("Location", RequestIdFilter.HEADER));
        configuration.setMaxAge(3600L);
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }
}
