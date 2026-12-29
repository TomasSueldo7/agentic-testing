# Data

The team's data policy. It is a per-project decision: fill it in during the setup.

| I need | How it is obtained here | Path / command | Decision |
|---|---|---|---|
| User per role | TODO | TODO | |
| Business entity | TODO | TODO | |
| Intermediate state | TODO | TODO | |
| Data per environment | TODO | TODO | |
| Cleanup | TODO | TODO | |

Forbidden: production users, undocumented manual seeds.

## Example policy (not a default: adapt it or discard it)

One team decided this for a product with several shared environments:

- Whatever can be obtained at runtime (read from the screen or the response, compute relationships) is obtained at runtime; do not depend on seed literals.
- No hooks are added that write data to the database to prepare a test.
- Every test runs in every environment, with no per-environment tag or skip; data may differ per environment (one data file per environment).
- If an environment is missing data, the test stays red with a note: the scenario is not adapted or hidden.
