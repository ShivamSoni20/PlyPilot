# Purchase planner verification

## Reproduce the three decisions

Run the local app and choose **Load local example**, then **Optimize layout**. Add the sample offcut, optimize again, edit its thickness to 12 mm and optimize a third time. **Reset project** clears the layout. The example uses 96 × 48 inch sheets at ₹2,400, zero trim, a 3 mm blade kerf and locked grain.

| Existing plywood | Sheets to buy | New spend | Spend avoided | Utilization |
| --- | ---: | ---: | ---: | ---: |
| None | 2 | ₹4,800 | ₹0 | 53.47% |
| 48 × 24 inches, 18 mm | 1 | ₹2,400 | ₹2,400 | 85.56% |
| 48 × 24 inches, 12 mm | 2 | ₹4,800 | ₹0 | 53.47% |

Chromium checks at 1366 × 820 and 360 × 820 exercised all three states. Both runs placed six pieces, removed old totals after edits, cleared the estimate on reset and showed no page-level horizontal overflow. Wide stock tables scroll independently. The optimizer fixtures verify the identities of the two squares on the offcut and the invariant 4,928 square inches of parts.

A local Node run measured 22.39 ms for the offcut example and 27.61 ms for 200 full-size pieces with 100 matching offcuts. Single runs include validation and comparison, exclude rendering and speech, and are machine dependent.

## Evidence and limits

Run npm run test, npm run lint, npm run typecheck and npm run build. The test suite covers the correction, finite stock, forbidden rotation, missing values, rejected layouts, kerf, measurements, API failures and audio validation. Unit tests use isolated fixtures.

A separate live upload of synthetic English speech through the app returned HTTP 200 and populated the transcript. The spoken sample requested four plywood pieces for a cupboard. The browser tested mixed mode and the server test used English. Earlier connection timeouts motivated a single retry on transient failures. A provider can charge for a repeated request if the first response is lost. No speech sample or API key is distributed.

Workshop feedback and physical cutting trials are pending. Amounts describe the example assumptions. Actual workshop savings depend on stock condition, supplier quotes and a verified cutting sequence. The app provides a purchase estimate and a proportional drawing. It does not generate machine instructions.
