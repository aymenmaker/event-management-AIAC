package ma.aiac.eventmanagement.common.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * A password that BCrypt can hash: at least 8 characters and at most
 * {@value BcryptPasswordValidator#MAX_BYTES} bytes once encoded in UTF-8.
 * BCrypt refuses longer inputs, so accented or non-Latin characters
 * (2 to 4 bytes each) count for more than one.
 */
@Documented
@Constraint(validatedBy = BcryptPasswordValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface BcryptPassword {

    String message() default "Le mot de passe doit contenir au moins 8 caractères et ne pas dépasser 72 octets";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
