package ma.aiac.eventmanagement.common.util;

import java.util.Locale;

public final class TextNormalizer {

    private TextNormalizer() {
    }

    public static String required(String value) {
        return value.trim();
    }

    public static String nullable(String value) {
        return value == null ? null : value.trim();
    }

    public static String email(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
