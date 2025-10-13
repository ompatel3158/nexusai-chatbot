from pplx_api import PerplexityClient, PerplexityRequest, Message
import os

# Test the pplx-api package
print("Testing pplx-api package...")
print(f"PerplexityClient: {PerplexityClient}")

# Check if we need an API key
try:
    client = PerplexityClient()
    print("Client created successfully")
except Exception as e:
    print(f"Error creating client: {e}")

# Let's also check the module contents
import inspect
print("\nPerplexityClient methods:")
methods = inspect.getmembers(PerplexityClient, predicate=inspect.ismethod)
for method_name, method in methods:
    print(f"  - {method_name}")

# Check class attributes/methods
print("\nPerplexityClient attributes/methods:")
for attr in dir(PerplexityClient):
    if not attr.startswith('_'):
        print(f"  - {attr}")