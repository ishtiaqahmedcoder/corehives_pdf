<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * An error whose message is safe and useful to show to the end user as-is
 * (e.g. "That password is incorrect"). Anything else is replaced by a
 * generic message so internal details never leak.
 */
class UserFacingException extends RuntimeException {}
