Add-Type -AssemblyName System.IO.Compression.FileSystem

$projectDir = "C:\Users\mruty\.gemini\antigravity\scratch\phase4-testing-qa"
$buildDir = Join-Path $env:TEMP "phase4_docx_build"
$outputDocx = Join-Path $projectDir "Internship_Phase4_Testing_QA_Report.docx"

if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
if (Test-Path $outputDocx) { Remove-Item -Force $outputDocx }

New-Item -ItemType Directory -Path "$buildDir\_rels" -Force | Out-Null
New-Item -ItemType Directory -Path "$buildDir\word\_rels" -Force | Out-Null

$contentTypes = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>
'@

$rootRels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
'@

$documentXml = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="44"/><w:color w:val="1A365D"/></w:rPr><w:t>INTERNSHIP PROJECT REPORT — PHASE 4</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>Testing and Quality Assurance (OrderFlow QA)</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:rPr><w:sz w:val="20"/><w:color w:val="4A5568"/></w:rPr><w:t>Date: December 1, 2026 | Runtime: Node.js v24.11.0 (Zero External Dependencies)</w:t></w:r>
    </w:p>
    <w:p/>

    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>1. Executive Summary &amp; Objective</w:t></w:r></w:p>
    <w:p><w:r><w:t>This internship report documents the step-by-step implementation of Phase 4: Testing and Quality Assurance using the OrderFlow QA backend microservice. The objective is to transition software from prototype code to reliable, maintainable, and production-ready engineering by implementing unit, integration, edge-case, system, user acceptance (UAT), and performance testing alongside debugging, peer code review standards, and test documentation.</w:t></w:r></w:p>
    <w:p/>

    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>2. Application Architecture (src/)</w:t></w:r></w:p>
    <w:p><w:r><w:t>• src/errors.js: Typed domain and HTTP error classes (ValidationError 400, NotFoundError 404, ConflictError 409, PayloadTooLargeError 413, PaymentError 502).</w:t></w:r></w:p>
    <w:p><w:r><w:t>• src/pricing.js: Integer-cent calculation engine (roundCents, calculateLineTotalCents, getTieredDiscountPercent, calculatePromoDiscountCents, calculateOrderTotals) avoiding floating-point drift.</w:t></w:r></w:p>
    <w:p><w:r><w:t>• src/inventory.js: O(1) Map-indexed InventoryStore (_bySku and _byCategory) with defensive copies and atomic two-phase reserveItems()/releaseItems().</w:t></w:r></w:p>
    <w:p><w:r><w:t>• src/orderService.js: OrderService orchestrating inventory reservation, pricing, dependency-injected paymentGateway, and compensating stock rollbacks on failure.</w:t></w:r></w:p>
    <w:p><w:r><w:t>• src/server.js: Native node:http REST API (/health, /products, /orders, /orders/:id/cancel) with X-Request-Id tracing and 64 KB MAX_BODY_BYTES protection.</w:t></w:r></w:p>
    <w:p/>

    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>3. Testing Pyramid Implemented (tests/)</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>3.1 Unit Testing (Isolated Components)</w:t></w:r></w:p>
    <w:p><w:r><w:t>tests/unit/pricing.test.js (6 tests) and tests/unit/inventory.test.js (4 tests) verify rounding, boundary brackets (9999 vs 10000, 19999 vs 20000), promo codes, SKU normalization, defensive copying, and duplicate SKU aggregation.</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>3.2 Edge Cases &amp; Error Handling</w:t></w:r></w:p>
    <w:p><w:r><w:t>tests/edge-cases/validationAndErrors.test.js (7 tests) validates NaN/Infinity, negative and float inputs, out-of-range quantities, unmet promo spend thresholds, partial stock failure atomicity, payment declines/timeouts, and double-cancellation prevention.</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>3.3 Integration Testing</w:t></w:r></w:p>
    <w:p><w:r><w:t>tests/integration/orderService.test.js (4 tests) uses spy/stub paymentGateway doubles and a fixed clock to validate cross-module data contracts and compensating inventory rollbacks.</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>3.4 System Testing (Live HTTP Server)</w:t></w:r></w:p>
    <w:p><w:r><w:t>tests/system/api.system.test.js (3 tests) starts createApp() on an ephemeral port and verifies HTTP endpoints, request tracing headers, state persistence, malformed JSON (400), missing routes (404), and oversized payload rejection (413).</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>3.5 User Acceptance Testing (UAT)</w:t></w:r></w:p>
    <w:p><w:r><w:t>tests/uat/userAcceptance.test.js (2 tests) verifies end-to-end customer workflows: purchasing out stock, 409 Conflict for a second buyer, order cancellation restocking, and safe retry after payment decline.</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>3.6 Performance Benchmarking</w:t></w:r></w:p>
    <w:p><w:r><w:t>tests/performance/benchmark.test.js (2 tests) enforces SLA thresholds: 10,000 O(1) SKU lookups completed in 26.41 ms (SLA &lt; 100 ms) and 1,000 end-to-end orders completed in 37.69 ms (SLA &lt; 500 ms).</w:t></w:r></w:p>
    <w:p/>

    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>4. Observed Test Execution &amp; Coverage Results</w:t></w:r></w:p>
    <w:p><w:r><w:t>Command Executed: npm run test:coverage</w:t></w:r></w:p>
    <w:p><w:r><w:t>• Total Suites: 7 | Total Tests: 28 | Passed: 28 | Failed: 0 | Duration: 374.40 ms</w:t></w:r></w:p>
    <w:p><w:r><w:t>• Overall Coverage: 92.46% Lines | 84.48% Branches | 89.19% Functions</w:t></w:r></w:p>
    <w:p><w:r><w:t>• Module Coverage: errors.js (100.00% lines), pricing.js (100.00% lines), orderService.js (93.89% lines), server.js (91.67% lines), inventory.js (83.78% lines).</w:t></w:r></w:p>
    <w:p/>

    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>5. Debugging &amp; Defect Resolution Log</w:t></w:r></w:p>
    <w:p><w:r><w:t>DEF-001 (HTTP 413 Socket Closure): System testing caught a SocketError when POST /orders exceeded 64 KB because readJsonBody() called req.destroy() before sendJson() could flush the 413 JSON response. Fixed in src/server.js by calling req.pause() and setting Connection: close on 413 responses, verified by re-running the full 28-test suite.</w:t></w:r></w:p>
    <w:p/>

    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2B6CB0"/></w:rPr><w:t>6. Code Review, Quality Standards &amp; Documentation</w:t></w:r></w:p>
    <w:p><w:r><w:t>Deliverables include docs/STEP_BY_STEP_GUIDE.md (mapping Phase 4 Objectives 1–12), docs/CODE_REVIEW_CHECKLIST.md (peer review rubric), and docs/TEST_PLAN_AND_RESULTS.md (formal test execution record).</w:t></w:r></w:p>
  </w:body>
</w:document>
'@

[System.IO.File]::WriteAllText("$buildDir\[Content_Types].xml", $contentTypes, [System.Text.Encoding]::UTF8)
[System.IO.File]::WriteAllText("$buildDir\_rels\.rels", $rootRels, [System.Text.Encoding]::UTF8)
[System.IO.File]::WriteAllText("$buildDir\word\document.xml", $documentXml, [System.Text.Encoding]::UTF8)

[System.IO.Compression.ZipFile]::CreateFromDirectory($buildDir, $outputDocx)
Remove-Item -Recurse -Force $buildDir
Write-Output "Generated: $outputDocx"
