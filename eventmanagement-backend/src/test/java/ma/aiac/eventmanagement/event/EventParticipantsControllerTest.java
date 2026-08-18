package ma.aiac.eventmanagement.event;

import ma.aiac.eventmanagement.common.exception.BusinessException;
import ma.aiac.eventmanagement.common.exception.ErrorCode;
import ma.aiac.eventmanagement.common.exception.GlobalExceptionHandler;
import ma.aiac.eventmanagement.common.security.AppUserPrincipal;
import ma.aiac.eventmanagement.participation.ParticipationService;
import ma.aiac.eventmanagement.participation.dto.EventParticipantResponse;
import ma.aiac.eventmanagement.participation.dto.EventParticipantsResponse;
import ma.aiac.eventmanagement.user.Role;
import ma.aiac.eventmanagement.user.RequesterType;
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

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class EventParticipantsControllerTest {

    @Mock private EventService eventService;
    @Mock private ParticipationService participationService;
    private MockMvc mockMvc;
    private final AppUserPrincipal principal = new AppUserPrincipal(
            1L, "nadia@aiac.ma", "encoded", Role.MEMBER, true
    );

    @BeforeEach
    void setUp() {
        HandlerMethodArgumentResolver resolver = new HandlerMethodArgumentResolver() {
            public boolean supportsParameter(MethodParameter parameter) {
                return parameter.getParameterType() == AppUserPrincipal.class;
            }
            public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer container,
                                          NativeWebRequest request, WebDataBinderFactory factory) {
                return principal;
            }
        };
        mockMvc = MockMvcBuilders.standaloneSetup(
                        new EventController(eventService, participationService)
                )
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(resolver)
                .build();
    }

    @Test
    void returnsSafeParticipantPayload() throws Exception {
        when(participationService.findEventParticipants(3L, principal)).thenReturn(
                new EventParticipantsResponse(3L, "Atelier AIAC", 4L, 1, List.of(
                        new EventParticipantResponse(8L, 12L, "Sara El Amrani",
                                "sara@aiac.ma", RequesterType.PROFESSEUR,
                                LocalDateTime.of(2026, 8, 1, 14, 0))
                ))
        );

        mockMvc.perform(get("/api/events/3/participants"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.participantCount").value(1))
                .andExpect(jsonPath("$.organizerId").value(4))
                .andExpect(jsonPath("$.participants.length()").value(1))
                .andExpect(jsonPath("$.participants[0].fullName").value("Sara El Amrani"))
                .andExpect(jsonPath("$.participants[0].email").value("sara@aiac.ma"))
                .andExpect(jsonPath("$.participants[0].requesterType").value("PROFESSEUR"))
                .andExpect(content().string(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsString("password")
                )))
                .andExpect(content().string(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsString("token")
                )));
    }

    @Test
    void forbiddenMemberGetsBusinessErrorPayload() throws Exception {
        when(participationService.findEventParticipants(3L, principal)).thenThrow(
                BusinessException.of(ErrorCode.EVENT_PARTICIPANTS_ACCESS_DENIED,
                        "Vous n’êtes pas autorisé à consulter les inscrits à cet événement")
        );

        mockMvc.perform(get("/api/events/3/participants"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("EVENT_PARTICIPANTS_ACCESS_DENIED"))
                .andExpect(jsonPath("$.path").value("/api/events/3/participants"));
    }
}
