package ma.aiac.eventmanagement.participation;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.exception.GlobalExceptionHandler;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.user.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ParticipationControllerTest {

    @Mock
    private ParticipationService participationService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        AppUserPrincipal principal = new AppUserPrincipal(
                1L, "nadia@aiac.ma", "encoded", Role.MEMBER, true
        );
        HandlerMethodArgumentResolver principalResolver = new HandlerMethodArgumentResolver() {
            @Override
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.getParameterType() == AppUserPrincipal.class;
            }

            @Override
            public Object resolveArgument(
                    MethodParameter parameter,
                    ModelAndViewContainer container,
                    NativeWebRequest request,
                    WebDataBinderFactory binderFactory
            ) {
                return principal;
            }
        };

        mockMvc = MockMvcBuilders
                .standaloneSetup(new ParticipationController(participationService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(principalResolver)
                .build();
    }

    @Test
    void organizerParticipationReturnsConflictResponse() throws Exception {
        when(participationService.participate(8L, 1L)).thenThrow(BusinessException.of(
                ErrorCode.EVENT_ORGANIZER_CANNOT_PARTICIPATE,
                "Vous ne pouvez pas participer à un événement que vous organisez"
        ));

        mockMvc.perform(post("/api/participations/events/8"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.code").value("EVENT_ORGANIZER_CANNOT_PARTICIPATE"))
                .andExpect(jsonPath("$.message").value(
                        "Vous ne pouvez pas participer à un événement que vous organisez"
                ))
                .andExpect(jsonPath("$.path").value("/api/participations/events/8"))
                .andExpect(jsonPath("$.fieldErrors").isEmpty());

        verify(participationService).participate(8L, 1L);
    }
}
