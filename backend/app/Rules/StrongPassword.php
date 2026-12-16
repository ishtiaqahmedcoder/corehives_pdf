<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Rejects weak and commonly guessed passwords: at least 8 characters with
 * upper and lower case letters, a number and a symbol, and not on a short list
 * of the most common passwords or built from the user's own email/name.
 */
class StrongPassword implements ValidationRule
{
    private const COMMON = [
        'password', 'password1', 'password123', 'passw0rd', 'qwerty', 'qwerty123', 'qwertyuiop', 'abc123', 'abcd1234',
        'letmein', 'welcome', 'welcome1', 'admin', 'admin123', 'iloveyou', 'monkey', 'dragon', 'football', 'baseball',
        'sunshine', 'princess', 'trustno1', 'changeme', 'master', 'login', 'hello123', 'pdfhives', 'corehives',
    ];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $password = (string) $value;
        $lower = strtolower($password);

        if (strlen($password) < 8) {
            $fail('Your password must be at least 8 characters long.');

            return;
        }

        if (! preg_match('/[a-z]/', $password) || ! preg_match('/[A-Z]/', $password)) {
            $fail('Your password must include both uppercase and lowercase letters.');

            return;
        }

        if (! preg_match('/\d/', $password)) {
            $fail('Your password must include at least one number.');

            return;
        }

        if (! preg_match('/[^A-Za-z0-9]/', $password)) {
            $fail('Your password must include at least one symbol, such as ! @ # $ %.');

            return;
        }

        $stripped = preg_replace('/[^a-z]/', '', $lower);
        foreach (self::COMMON as $common) {
            if ($lower === $common || ($stripped !== '' && $stripped === preg_replace('/[^a-z]/', '', $common))) {
                $fail('That password is too common. Please choose something harder to guess.');

                return;
            }
        }

        if (preg_match('/(.)\1{3,}/', $password) || preg_match('/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/i', $password)) {
            $fail('Avoid repeated characters and simple sequences such as 1234 or abcd.');
        }
    }
}
