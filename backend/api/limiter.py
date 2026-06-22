from slowapi import Limiter
from slowapi.util import get_remote_address

# Shared limiter instance. Defined here (not in main.py) so routes.py can import it
# for @limiter.limit(...) decorators without a circular import.
limiter = Limiter(key_func=get_remote_address)
