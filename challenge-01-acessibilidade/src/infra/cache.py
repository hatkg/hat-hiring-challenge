import time

cache = {}

def get_cache(key):
    if key in cache:
        data, timestamp = cache[key]
        
        if time.time() - timestamp < 60:
            return data
        
    return None

def set_cache(key, value):
    cache[key] = (value, time.time())