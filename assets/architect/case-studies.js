/*
 * Architecture case studies shown in the "Architecture" section.
 * Client names are deliberately anonymised to industry level.
 * To add one, append an object to this list.
 *   status:   delivered | proposed | poc   (badge on the case)
 *   category: ai | modernisation | integration | platforms   (filter chips)
 * blueprints: optional [{ src, caption }] draw.io exports shown under the case.
 * Diagram coordinates use a 640 x 380 canvas; each node is drawn centred on
 * its x/y. Node kinds: client, gateway, service, data, external.
 */
window.CASE_STUDIES = [
  {
    id: 'email-order-to-sap',
    title: 'Email Order Intake to SAP Automation',
    short: 'Email to SAP',
    category: 'ai',
    status: 'proposed',
    meta: 'Global specialty materials manufacturer · 2026 · Solution Architect',
    tagline: 'Replacing hourly RPA batches with an event-driven, API-first pipeline that turns emailed purchase orders into SAP sales orders.',
    tags: ['Azure Durable Functions', 'Azure OpenAI', 'Service Bus', 'API Management', 'SAP S/4HANA'],
    problem: 'Customer purchase orders arrived by email in many formats and were keyed into SAP by hand: slow at peaks, error-prone on multi-line orders, and with no visibility of the order pipeline.',
    constraints: [
      'SAP stays the system of record; the cloud side gets display-only RFC access',
      'The partner order platform integrates only through APIs, never the database',
      'Microsoft 365 sits outside the Azure subscription',
      'Full audit trail, versioned user edits and re-extraction without losing history',
      'Private endpoints only for data stores'
    ],
    solution: 'Graph change notifications trigger an intake function; Service Bus starts one Durable orchestration per email that classifies and extracts with Document Intelligence and Azure OpenAI, then pre-validates with read-only RFC lookups. READY orders are claimed by the partner platform through APIM, which validates, simulates and posts them into S/4HANA under a separate identity.',
    decisions: [
      ['Service Bus over storage queues', 'dead-lettering, duplicate detection, scheduled retries and sessions for little extra cost'],
      ['APIM-fronted Orders API as the only boundary', 'one OpenAPI contract, while SQL and Blob stay private'],
      ['Two RFC identities', 'the cloud only reads; the partner platform alone posts, idempotently'],
      ['Event-driven intake via Graph webhooks', 'processing starts in seconds instead of hourly, with a reconciliation sweep as a safety net']
    ],
    tradeoff: 'Splitting responsibilities between Azure and the partner platform adds an API contract to govern, but keeps SAP posting rights narrow and auditable.',
    blueprints: [{ src: 'assets/architect/diagrams/email-order-to-sap.webp', caption: 'Target architecture v5: intake, processing, API and data layers with the SAP boundary' }],
    diagram: {
      nodes: [
        { id: 'mail', label: 'Shared mailbox', sub: 'Exchange + Graph', kind: 'client', x: 80, y: 60 },
        { id: 'intake', label: 'Intake function', sub: 'webhook · fetch', kind: 'gateway', x: 240, y: 60 },
        { id: 'bus', label: 'Service Bus', sub: 'queues + DLQ', kind: 'gateway', x: 240, y: 160 },
        { id: 'orch', label: 'Durable orch.', sub: 'classify · validate', kind: 'service', x: 400, y: 60 },
        { id: 'ai', label: 'AI services', sub: 'DocIntel + OpenAI', kind: 'service', x: 400, y: 160 },
        { id: 'api', label: 'APIM + Orders API', sub: 'OAuth · versioned', kind: 'gateway', x: 400, y: 250 },
        { id: 'data', label: 'SQL + Blob', sub: 'private endpoints', kind: 'data', x: 400, y: 340 },
        { id: 'rfc', label: 'RFC adapter', sub: 'read-only lookups', kind: 'external', x: 560, y: 60 },
        { id: 'sap', label: 'S/4HANA', sub: 'system of record', kind: 'external', x: 560, y: 160 },
        { id: 'partner', label: 'Order platform', sub: 'claim · post', kind: 'external', x: 560, y: 250 }
      ],
      edges: [['mail', 'intake'], ['intake', 'bus'], ['bus', 'orch'], ['orch', 'ai'], ['orch', 'rfc'], ['rfc', 'sap'], ['partner', 'api'], ['api', 'data'], ['partner', 'sap']]
    }
  },
  {
    id: 'llm-api-gateway',
    title: 'LLM API Management & Observability',
    short: 'LLM gateway',
    category: 'ai',
    status: 'proposed',
    meta: 'AI inference cloud provider · 2026 · Proposed architecture',
    tagline: 'A multi-tenant control plane that governs, meters and observes every call to a fleet of LLM endpoints.',
    tags: ['API gateway', 'Event-driven', 'Multi-tenant', 'Rate limiting', 'Grafana'],
    problem: 'OpenAI-style LLM APIs were consumed by many internal and external clients with no central way to meter token usage, enforce limits and quotas, block abusive consumers or report cost and KPIs.',
    constraints: [
      'Meter calls, input/output tokens, latency and failures per client, key, tenant and model',
      'Rate limits per second and minute, tokens per minute, concurrency, plus daily and monthly quotas',
      'API keys, IP allow / block lists, suspension and automatic blocking',
      'Strict tenant data isolation',
      'KPIs exposed through APIs for dashboards and other apps'
    ],
    solution: 'Every request flows through an ordered data-plane pipeline: IP blocklist, authentication, authorisation, policy, rate limit, quota and governance, then the LLM proxy with token capture. Each step emits events to an at-least-once broker whose consumers aggregate usage, raise predictive and anomaly alerts, and write per-tenant stores behind a custom UI, Grafana and an enterprise API.',
    decisions: [
      ['Fail-fast pipeline', 'each check short-circuits to a common failure and response handler'],
      ['Asynchronous event broker', 'metering and analytics stay off the request hot path'],
      ['Dedicated storage per tenant', 'cache, config, time-series and analytics stores isolated per tenant'],
      ['Retry plus dead-letter at the proxy', 'endpoint failures lose neither requests nor token data']
    ],
    tradeoff: 'At-least-once delivery makes metering reliable, but every consumer must be idempotent to avoid double-counting tokens.',
    blueprints: [{ src: 'assets/architect/diagrams/llm-api-gateway.webp', caption: 'Policy pipeline, event broker and per-tenant observability stores' }],
    diagram: {
      nodes: [
        { id: 'client', label: 'API clients', sub: 'apps · tenants', kind: 'client', x: 80, y: 190 },
        { id: 'auth', label: 'Policy pipeline', sub: 'IP · authN · authZ', kind: 'gateway', x: 240, y: 100 },
        { id: 'limits', label: 'Rate & quota', sub: 'limits · governance', kind: 'gateway', x: 240, y: 280 },
        { id: 'proxy', label: 'LLM proxy', sub: 'retry + DLQ', kind: 'service', x: 400, y: 60 },
        { id: 'broker', label: 'Event broker', sub: 'at-least-once', kind: 'service', x: 400, y: 190 },
        { id: 'usage', label: 'Usage & alerts', sub: 'aggregate · anomaly', kind: 'service', x: 400, y: 320 },
        { id: 'llm', label: 'LLM endpoints', sub: 'load balanced', kind: 'external', x: 560, y: 60 },
        { id: 'store', label: 'Tenant stores', sub: 'cache · TSDB · ops', kind: 'data', x: 560, y: 190 },
        { id: 'dash', label: 'Dashboards', sub: 'Grafana · KPI API', kind: 'client', x: 560, y: 320 }
      ],
      edges: [['client', 'auth'], ['auth', 'limits'], ['limits', 'proxy'], ['proxy', 'llm'], ['auth', 'broker'], ['limits', 'broker'], ['proxy', 'broker'], ['broker', 'usage'], ['broker', 'store'], ['usage', 'store'], ['store', 'dash']]
    }
  },
  {
    id: 'enterprise-ai-data-access',
    title: 'Enterprise AI Data-Access Platform',
    short: 'AI data access',
    category: 'ai',
    status: 'poc',
    meta: 'In-house enterprise AI product · 2025 - 2026 · Product Architect',
    tagline: 'A governed natural-language gateway that lets business users query SQL, SAP and SharePoint data through pluggable MCP connectors.',
    tags: ['Model Context Protocol', 'Azure AI Foundry', 'AI gateway', 'Plugin architecture', 'RBAC'],
    problem: 'Business users depended on a few SQL and system experts for answers from enterprise data spread across databases, SAP and document stores, which slowed decisions and risked inconsistent or insecure queries.',
    constraints: [
      'Strict tenant isolation, with per-tenant credentials resolved at runtime',
      'RBAC and AI guardrails on every request',
      'Write operations need explicit user confirmation',
      'Deployable on Azure, AWS or on-premises',
      'New data sources without changing the core'
    ],
    solution: 'Chat, web, SDK and low-code channels enter through an AI gateway (routing, rate limiting, caching, validation). An orchestration layer uses LLMs, search and a catalog database to plan queries, then runs them through per-source MCP plugins, with every step audited.',
    decisions: [
      ['One MCP plugin per data source', 'the core stays unchanged as sources grow'],
      ['Central AI gateway', 'throttling, caching, content safety and RBAC in one place'],
      ['Catalog DB for tenant resolution', 'credentials and schema metadata never enter prompts'],
      ['Write confirmation + audit', 'the AI cannot change data unintentionally']
    ],
    tradeoff: 'The plugin hop adds latency and more components to operate, in exchange for source-agnostic extensibility.',
    blueprints: [{ src: 'assets/architect/diagrams/enterprise-ai-data-access.webp', caption: 'Experience, gateway, orchestration and MCP connector layers' }],
    diagram: {
      nodes: [
        { id: 'chat', label: 'Chat & web apps', sub: 'Teams · Slack · web', kind: 'client', x: 80, y: 100 },
        { id: 'sdk', label: 'SDK & low-code', sub: 'REST · MCP', kind: 'client', x: 80, y: 280 },
        { id: 'gw', label: 'AI gateway', sub: 'APIM · RBAC · limits', kind: 'gateway', x: 240, y: 190 },
        { id: 'orch', label: 'Orchestrator', sub: 'Foundry agents', kind: 'service', x: 400, y: 100 },
        { id: 'plug', label: 'Plugin manager', sub: 'MCP clients', kind: 'service', x: 400, y: 280 },
        { id: 'llm', label: 'LLM + safety', sub: 'Azure OpenAI', kind: 'external', x: 560, y: 60 },
        { id: 'cat', label: 'Catalog + vector', sub: 'tenant meta · search', kind: 'data', x: 560, y: 170 },
        { id: 'src', label: 'Enterprise data', sub: 'SAP · SQL · docs', kind: 'external', x: 560, y: 300 }
      ],
      edges: [['chat', 'gw'], ['sdk', 'gw'], ['gw', 'orch'], ['orch', 'llm'], ['orch', 'cat'], ['orch', 'plug'], ['plug', 'src']]
    }
  },
  {
    id: 'agentic-data-ingestion',
    title: 'Agentic AI Data-Ingestion Workbench',
    short: 'Agentic data',
    category: 'ai',
    status: 'proposed',
    meta: 'Supply-chain network consulting · 2026 · Solution Architect',
    tagline: 'A human-in-the-loop agentic workflow that turns messy client operational data into a validated, auditable standard sales file.',
    tags: ['Agentic AI', 'Azure AI Foundry', 'Databricks', 'Azure AI Search', 'Human-in-the-loop'],
    problem: 'Consultants spent weeks manually interpreting, mapping, enriching and validating heterogeneous client data (sales, purchase orders, inventory, masters) to build the input needed for network and transportation analyses.',
    constraints: [
      'Client data arrives in varying formats, naming and completeness',
      'Consultants stay in control of decisions with material business impact',
      'Every output value must be traceable and auditable',
      'Runs must be repeatable after consultant changes, without rebuilding',
      'Extends an existing app deployed in client-specific Azure resource groups'
    ],
    solution: 'A React and .NET workbench backed by a Python AI service: agents profile the data, propose mappings and produce an explicit transformation plan; after consultant approval Databricks executes deterministic code over the full dataset. Rules and assumptions live in a governed AI Search knowledge base, project state and approvals in Azure SQL.',
    decisions: [
      ['Agents plan, Databricks executes', 'keeps LLM reasoning out of row-level processing, so runs are repeatable'],
      ['Approval checkpoints', 'high-confidence work auto-approves, business-impacting calls escalate'],
      ['Governed knowledge layer', 'reusable rules are promoted only after admin approval'],
      ['Targeted validation feedback', 'failures go back to the responsible agent, not a full restart']
    ],
    tradeoff: 'Approval checkpoints slow end-to-end automation, but keep every output business-defensible.',
    blueprints: [{ src: 'assets/architect/diagrams/agentic-data-ingestion.webp', caption: 'Proposed v2 platform: existing app extended with an AI service' }, { src: 'assets/architect/diagrams/agentic-data-ingestion-flow.webp', caption: 'Agentic flow from client file to sales file, with consultant checkpoints' }],
    diagram: {
      nodes: [
        { id: 'user', label: 'Consultant', sub: 'web workbench', kind: 'client', x: 80, y: 190 },
        { id: 'fd', label: 'Front Door + WAF', sub: 'secure entry', kind: 'gateway', x: 240, y: 100 },
        { id: 'idp', label: 'Entra ID', sub: 'SSO', kind: 'gateway', x: 240, y: 280 },
        { id: 'app', label: 'Workbench app', sub: 'React + .NET', kind: 'service', x: 400, y: 60 },
        { id: 'ai', label: 'AI agent service', sub: 'Python', kind: 'service', x: 400, y: 170 },
        { id: 'dbx', label: 'Databricks', sub: 'transform · validate', kind: 'service', x: 400, y: 290 },
        { id: 'llm', label: 'Azure OpenAI', sub: 'Foundry agents', kind: 'external', x: 560, y: 50 },
        { id: 'kb', label: 'AI Search KB', sub: 'rules · assumptions', kind: 'data', x: 560, y: 140 },
        { id: 'sql', label: 'Azure SQL', sub: 'state · approvals', kind: 'data', x: 560, y: 230 },
        { id: 'lake', label: 'ADLS + Delta', sub: 'raw · curated', kind: 'data', x: 560, y: 320 }
      ],
      edges: [['user', 'fd'], ['user', 'idp'], ['fd', 'app'], ['app', 'ai'], ['ai', 'llm'], ['ai', 'kb'], ['ai', 'sql'], ['ai', 'dbx'], ['dbx', 'lake']]
    }
  },
  {
    id: 'config-doc-ai',
    title: 'Metadata-Driven Document AI Platform',
    short: 'Document AI',
    category: 'ai',
    status: 'proposed',
    meta: 'US financial services · 2026 · Proposed architecture',
    tagline: 'Turning a hard-coded document classification and extraction engine into a configurable workflow product.',
    tags: ['Azure OpenAI Vision', 'Document Intelligence', 'Service Bus', 'Workflow engine', 'Plugins'],
    problem: 'An Azure-based engine classified and extracted more than ten financial document types from mixed PDFs, but prompts, validation rules and the workflow were all coded in Python: every new document type or rule meant a developer and a deployment.',
    constraints: [
      'Onboard new document types and rules without a code deployment',
      'Keep confidence-based routing to manual review and the existing governance checks',
      'Avoid lock-in to a single AI provider',
      'Must scale as a product across customers'
    ],
    solution: 'Business behaviour moves into a metadata repository: document types, workflows, prompts, output schemas, validation, routing and confidence rules. A generic workflow orchestrator reads that metadata and runs pluggable step executors (classify, extract, validate, fraud checks, email, webhook) through an AI-provider abstraction layer.',
    decisions: [
      ['Workflows as metadata', 'required and optional steps with per-step failure handling act as feature toggles'],
      ['Common step contract', 'new capabilities ship as plugins loaded at runtime'],
      ['Versioned prompt repository', 'prompts, variables and model mapping change without releases'],
      ['AI model abstraction layer', 'extraction is decoupled from any single LLM vendor']
    ],
    tradeoff: 'A generic engine costs more design effort and needs strong configuration governance, but removes the developer dependency for every new document type.',
    diagram: {
      nodes: [
        { id: 'admin', label: 'Admin portal', sub: 'configuration UI', kind: 'client', x: 80, y: 100 },
        { id: 'intake', label: 'Document intake', sub: 'mixed PDFs', kind: 'client', x: 80, y: 280 },
        { id: 'meta', label: 'Metadata repo', sub: 'workflows · prompts', kind: 'data', x: 240, y: 100 },
        { id: 'bus', label: 'Service Bus', sub: 'job trigger', kind: 'gateway', x: 240, y: 280 },
        { id: 'engine', label: 'Workflow engine', sub: 'state · retry', kind: 'service', x: 400, y: 150 },
        { id: 'steps', label: 'Step plugins', sub: 'classify · extract', kind: 'service', x: 400, y: 280 },
        { id: 'ai', label: 'AI model layer', sub: 'OpenAI · DocIntel', kind: 'external', x: 560, y: 150 },
        { id: 'review', label: 'Human review', sub: 'low confidence', kind: 'client', x: 560, y: 245 },
        { id: 'notify', label: 'Integrations', sub: 'email · webhook', kind: 'external', x: 560, y: 335 }
      ],
      edges: [['admin', 'meta'], ['intake', 'bus'], ['meta', 'engine'], ['bus', 'engine'], ['engine', 'steps'], ['steps', 'ai'], ['steps', 'review'], ['steps', 'notify']]
    }
  },
  {
    id: 'hr-assistant',
    title: 'Enterprise HR Assistant Re-platform',
    short: 'HR assistant',
    category: 'ai',
    status: 'proposed',
    meta: 'Large multi-business enterprise · 2025 - 2026 · Solution Architect',
    tagline: 'Moving an enterprise HR chatbot to Azure AI Foundry with RAG, while keeping the HRMS core in place.',
    tags: ['Azure AI Foundry', 'Azure OpenAI RAG', 'API Management', 'Container Apps', 'Microsoft Teams'],
    problem: 'An HR assistant used across web, Teams and mobile (policy FAQs, payslips, leave, profile updates, proactive nudges) ran on an ageing bot platform and needed a modern GenAI foundation with retrieval and stronger governance.',
    constraints: [
      'Existing HRMS and analytics stores are retained',
      'Multi-channel: browser, Microsoft Teams and mobile / portal apps',
      'Policy answers restricted per business unit, with multilingual support',
      'Isolated DEV, UAT and PROD environments',
      'Third-party HR systems reachable only through the API layer'
    ],
    solution: 'An Azure AI Foundry agent with Bot Service channels replaces the old bot. Traffic enters through Front Door with WAF and per-environment API Management into Python microservices on Container Apps, which combine Azure OpenAI with AI Search over HR policies and call the HRMS and third-party APIs. Logic Apps run scheduled Teams nudges.',
    decisions: [
      ['Retain the HRMS and analytics stores', 'limits migration risk; batch sync feeds master data'],
      ['RAG with metadata filtering', 'policy answers scoped by business unit and language'],
      ['API Management per environment', 'central throttling, policies and versioning for every backend'],
      ['Managed identity, Key Vault, private endpoints', 'no secrets in code and private access to data and AI services']
    ],
    tradeoff: 'A hybrid estate avoids a big-bang migration, at the cost of maintaining cross-cloud data sync for a while.',
    diagram: {
      nodes: [
        { id: 'users', label: 'Employees', sub: 'web · Teams · mobile', kind: 'client', x: 80, y: 190 },
        { id: 'agent', label: 'AI Foundry agent', sub: 'bot channels', kind: 'gateway', x: 240, y: 100 },
        { id: 'apim', label: 'Front Door + APIM', sub: 'WAF · throttling', kind: 'gateway', x: 240, y: 280 },
        { id: 'svc', label: 'Microservices', sub: 'Container Apps', kind: 'service', x: 400, y: 190 },
        { id: 'llm', label: 'Azure OpenAI', sub: 'GPT models', kind: 'external', x: 560, y: 60 },
        { id: 'search', label: 'AI Search', sub: 'policy RAG index', kind: 'data', x: 560, y: 150 },
        { id: 'hr', label: 'HRMS (retained)', sub: 'payslip · leave', kind: 'external', x: 560, y: 240 },
        { id: 'sql', label: 'SQL + analytics', sub: 'feedback · insights', kind: 'data', x: 560, y: 330 }
      ],
      edges: [['users', 'agent'], ['agent', 'apim'], ['apim', 'svc'], ['svc', 'llm'], ['svc', 'search'], ['svc', 'hr'], ['svc', 'sql']]
    }
  },
  {
    id: 'field-service-rag',
    title: 'AI Service Knowledge Assistant (RAG)',
    short: 'Service RAG',
    category: 'ai',
    status: 'proposed',
    meta: 'Industrial equipment manufacturer · 2026 · Solution Architect',
    tagline: 'Grounded, cited answers from product manuals for field engineers on any device.',
    tags: ['RAG', 'GCP Cloud Run', 'Vertex AI', 'Hybrid search', 'Python'],
    problem: 'Field engineers fixed equipment on site using paper manuals and personal experience, which made resolution slow and inconsistent.',
    constraints: [
      'Google Cloud mandated as the hosting platform',
      'About a thousand mixed-format documents with embedded images',
      'Answers only from approved documents, otherwise a fixed "insufficient information" reply',
      'Text and voice input, scaling from a small pilot to hundreds of users'
    ],
    solution: 'An ingestion pipeline parses, OCRs, extracts images, enriches metadata and embeds documents into a vector store; containerised backend and Q&A agent services on Cloud Run use hybrid search plus an LLM to return short answers with citations and diagrams.',
    decisions: [
      ['Hybrid similarity + keyword retrieval', 'part numbers and error codes need exact matches as well as semantic recall'],
      ['Strict grounding with citations', 'trust in the field and no invented procedures'],
      ['Containerised services on Cloud Run', 'scales from pilot to production without managing clusters'],
      ['Admin re-index and feedback capture', 'content owners keep knowledge current and review answer quality']
    ],
    tradeoff: 'Strict grounding sometimes declines answerable questions, in exchange for zero unsupported guidance.',
    blueprints: [{ src: 'assets/architect/diagrams/field-service-rag.webp', caption: 'Ingestion pipeline and grounded query flow on Google Cloud' }],
    diagram: {
      nodes: [
        { id: 'user', label: 'Field engineers', sub: 'web · text / voice', kind: 'client', x: 80, y: 190 },
        { id: 'gw', label: 'API gateway', sub: 'Cloud IAM', kind: 'gateway', x: 240, y: 190 },
        { id: 'be', label: 'Backend service', sub: 'Cloud Run', kind: 'service', x: 400, y: 100 },
        { id: 'rag', label: 'Q&A agent', sub: 'Python · Cloud Run', kind: 'service', x: 400, y: 240 },
        { id: 'ingest', label: 'Ingestion', sub: 'parse · OCR · embed', kind: 'service', x: 400, y: 330 },
        { id: 'sql', label: 'Cloud SQL', sub: 'metadata · feedback', kind: 'data', x: 560, y: 60 },
        { id: 'llm', label: 'Vertex AI', sub: 'embeddings + LLM', kind: 'external', x: 560, y: 150 },
        { id: 'vec', label: 'Vector store', sub: 'hybrid search', kind: 'data', x: 560, y: 240 },
        { id: 'docs', label: 'Knowledge docs', sub: 'manuals', kind: 'external', x: 560, y: 330 }
      ],
      edges: [['user', 'gw'], ['gw', 'be'], ['be', 'rag'], ['be', 'sql'], ['rag', 'vec'], ['rag', 'llm'], ['docs', 'ingest'], ['ingest', 'vec']]
    }
  },
  {
    id: 'marketing-mix',
    title: 'Marketing Mix Modelling Platform',
    short: 'Marketing mix',
    category: 'ai',
    status: 'proposed',
    meta: 'Global consulting firm · 2026 · Solution Architect',
    tagline: 'An Azure data and modelling platform for Bayesian marketing mix models and budget scenarios.',
    tags: ['Azure Databricks', 'Data Factory', 'PyMC', 'React', 'Azure OpenAI'],
    problem: 'Consultants needed to replace a spreadsheet-fed marketing mix tool with a platform that ingests channel data, runs advanced models and shows results and what-if scenarios to clients.',
    constraints: [
      'Azure preferred, API-first, secure data handling',
      'File ingestion first, ad-platform and CRM APIs in a later phase',
      'Weekly model refresh and fast recomputation for scenarios',
      'A build of a few months'
    ],
    solution: 'Batch ingestion through Data Factory into Databricks for validation, transformation and PyMC models (adstock, saturation, channel effects), stored in ADLS and SQL; Python APIs serve a React app behind APIM, WAF and Front Door, with Azure OpenAI generating insight narratives.',
    decisions: [
      ['Phased sources: files, then APIs', 'value early without waiting for every connector'],
      ['Databricks for transform and modelling', 'one scalable engine for data prep and Bayesian fitting'],
      ['Lake + relational serving split', 'cheap history in the lake, fast dashboard queries from SQL'],
      ['Entra ID, RBAC and Key Vault', 'consultant and client access separated, no embedded secrets']
    ],
    tradeoff: 'A full lakehouse adds platform overhead compared with a lighter analytics stack, but supports weekly refresh and growing data sources.',
    blueprints: [{ src: 'assets/architect/diagrams/marketing-mix.webp', caption: 'Phased sources, ingestion, transform, storage and presentation layers' }],
    diagram: {
      nodes: [
        { id: 'ads', label: 'Ad platforms', sub: 'phase 2 APIs', kind: 'external', x: 80, y: 60 },
        { id: 'files', label: 'CSV / Excel', sub: 'phase 1 sources', kind: 'external', x: 80, y: 180 },
        { id: 'users', label: 'Consultants', sub: 'and clients', kind: 'client', x: 80, y: 320 },
        { id: 'ingest', label: 'Ingestion', sub: 'Data Factory', kind: 'gateway', x: 240, y: 120 },
        { id: 'edge', label: 'APIM + WAF', sub: 'Front Door', kind: 'gateway', x: 240, y: 300 },
        { id: 'dbx', label: 'Databricks', sub: 'transform + PyMC', kind: 'service', x: 400, y: 60 },
        { id: 'api', label: 'App services', sub: 'React + Python API', kind: 'service', x: 400, y: 240 },
        { id: 'store', label: 'ADLS + SQL', sub: 'lake + serving', kind: 'data', x: 560, y: 150 },
        { id: 'llm', label: 'Azure OpenAI', sub: 'insight narratives', kind: 'external', x: 560, y: 300 }
      ],
      edges: [['ads', 'ingest'], ['files', 'ingest'], ['ingest', 'dbx'], ['dbx', 'store'], ['users', 'edge'], ['edge', 'api'], ['api', 'store'], ['api', 'llm']]
    }
  },
  {
    id: 'spend-analytics',
    title: 'AI-Driven Indirect Spend Analytics',
    short: 'Spend AI',
    category: 'ai',
    status: 'proposed',
    meta: 'Procurement & supply chain · 2025 · Solution Architect',
    tagline: 'An Azure data platform that cleans, de-duplicates and classifies messy spend data into a live spend cube.',
    tags: ['Azure Data Factory', 'Databricks', 'Azure OpenAI', 'React / Node.js', 'SignalR'],
    problem: 'Procurement transactions arrived from several source systems with inconsistent vendor names, duplicates and missing categories, so spend reporting was inaccurate and supplier consolidation was hard.',
    constraints: [
      'Large CSV / XLSX uploads with validation, staging, error logs and audit trail',
      'Corporate SSO (SAML / OIDC) with role-based access',
      'Human review loop for vendor normalisation and multi-level classification',
      'Option to host the app tier on client infrastructure',
      'Secrets in a vault, encryption at rest, private endpoints'
    ],
    solution: 'A React front end and REST API behind Front Door with SSO. Uploads land in Blob storage and trigger Data Factory pipelines that run Databricks notebooks for vendor normalisation and AI-assisted classification, writing a spend cube to Azure SQL with live SignalR updates on the dashboards.',
    decisions: [
      ['Data Factory orchestrating Databricks', 'Spark scales for heavy normalisation and classification'],
      ['Functions for event-driven steps', 'file checks and notifications never load the API'],
      ['Managed identity + Key Vault', 'no secrets in configuration anywhere in the pipeline'],
      ['Hybrid option: on-prem app tier, cloud data tier', 'meets hosting needs while keeping elastic processing']
    ],
    tradeoff: 'Decoupled ingestion adds pipeline latency before dashboards refresh, but keeps uploads responsive and lets processing scale independently.',
    blueprints: [{ src: 'assets/architect/diagrams/spend-analytics.webp', caption: 'Application tier: secure entry, frontend, backend and live notifications' }],
    diagram: {
      nodes: [
        { id: 'user', label: 'Procurement team', sub: 'browser', kind: 'client', x: 80, y: 190 },
        { id: 'fd', label: 'Front Door + WAF', sub: 'edge routing', kind: 'gateway', x: 240, y: 110 },
        { id: 'aad', label: 'SSO', sub: 'SAML / OIDC', kind: 'gateway', x: 240, y: 270 },
        { id: 'api', label: 'REST API', sub: 'App Service', kind: 'service', x: 400, y: 60 },
        { id: 'fn', label: 'Function App', sub: 'event-driven jobs', kind: 'service', x: 400, y: 160 },
        { id: 'adf', label: 'ADF pipelines', sub: 'ingest · orchestrate', kind: 'service', x: 400, y: 260 },
        { id: 'sql', label: 'Azure SQL', sub: 'spend cube', kind: 'data', x: 560, y: 50 },
        { id: 'dbx', label: 'Databricks', sub: 'normalise · classify', kind: 'service', x: 560, y: 140 },
        { id: 'ai', label: 'Azure OpenAI', sub: 'AI enrichment', kind: 'external', x: 560, y: 230 },
        { id: 'blob', label: 'Blob storage', sub: 'raw uploads', kind: 'data', x: 560, y: 320 }
      ],
      edges: [['user', 'fd'], ['user', 'aad'], ['fd', 'api'], ['api', 'sql'], ['api', 'fn'], ['fn', 'adf'], ['adf', 'dbx'], ['adf', 'blob'], ['dbx', 'sql'], ['dbx', 'ai']]
    }
  },
  {
    id: 'multitenant-saas',
    title: 'Multi-tenant SaaS: Shared Compute, Own Data',
    short: 'Multi-tenant',
    category: 'modernisation',
    status: 'proposed',
    meta: 'Supply-chain & trade advisory SaaS · 2025 - 2026 · Solution Architect',
    tagline: 'Re-architecting a per-client deployed monolith into a hybrid multi-tenant Azure platform: one shared compute "brain", isolated data per tenant.',
    tags: ['Azure', 'Multi-tenancy', 'Microservices', 'Strangler fig', 'Azure OpenAI'],
    problem: 'Every client ran a full copy of a monolithic application in its own resource group, so each release meant redeploying per tenant (over an hour each), compute sat underused and logs were scattered across environments.',
    constraints: [
      'Tenant data must stay isolated: separate databases and Key Vault per client',
      'Data residency: client databases remain in their region',
      'A growing tenant base with duplicated compute and networking cost',
      'No big-bang rewrite of the live monolith'
    ],
    solution: 'A hybrid model: a central "brain" of shared microservices (core APIs plus an AI and search tier) behind Front Door and WAF, routing by tenant subdomain to per-client data resource groups, with the monolith migrated incrementally using the strangler pattern.',
    decisions: [
      ['Shared compute, per-tenant data', 'deploy once centrally, keep isolation where it matters: data and secrets'],
      ['Subdomain-based tenant routing', 'one entry point resolves each tenant to its own data connections'],
      ['Strangler-pattern migration', 'services are carved out of the monolith without stopping delivery'],
      ['Common service libraries', 'auth, resilience, telemetry and caching consistent across services']
    ],
    tradeoff: 'Gives up physical compute isolation and adds a little cross-resource-group latency, in return for a much lower projected run cost and single-shot deployments.',
    blueprints: [{ src: 'assets/architect/diagrams/multitenant-saas.webp', caption: 'Instance-per-client resource groups around shared platform modules' }],
    diagram: {
      nodes: [
        { id: 'users', label: 'Tenant users', sub: 'client subdomains', kind: 'client', x: 80, y: 190 },
        { id: 'fd', label: 'Front Door + WAF', sub: 'tenant routing', kind: 'gateway', x: 240, y: 190 },
        { id: 'core', label: 'Core services', sub: '.NET · Node · Python', kind: 'service', x: 400, y: 100 },
        { id: 'ai', label: 'AI services', sub: 'search · research', kind: 'service', x: 400, y: 280 },
        { id: 'db', label: 'Tenant DBs', sub: 'SQL + Cosmos per RG', kind: 'data', x: 560, y: 60 },
        { id: 'lake', label: 'Tenant pipelines', sub: 'ADF + Databricks', kind: 'data', x: 560, y: 150 },
        { id: 'llm', label: 'Azure OpenAI', sub: 'AI Foundry', kind: 'external', x: 560, y: 240 },
        { id: 'geo', label: 'Maps & search', sub: 'geo services', kind: 'external', x: 560, y: 330 }
      ],
      edges: [['users', 'fd'], ['fd', 'core'], ['core', 'ai'], ['core', 'db'], ['core', 'lake'], ['ai', 'llm'], ['ai', 'geo']]
    }
  },
  {
    id: 'legacy-itsm-archival',
    title: 'Legacy ITSM Data Archival Platform',
    short: 'Archival',
    category: 'modernisation',
    status: 'proposed',
    meta: 'Global agribusiness · 2026 · Solution Architect',
    tagline: 'Retiring a Salesforce-based ITSM tool by moving years of HR, non-HR and custom-app history into a secure, searchable, read-only archive on AWS.',
    tags: ['AWS Glue', 'Step Functions', 'ECS Fargate', 'OpenSearch', 'Entra ID RBAC'],
    problem: 'Terabytes of historical service-desk records and business-critical attachments had to leave a legacy Salesforce-based ITSM tool, yet stay retrievable for audit, legal and compliance needs across HR, non-HR and custom-app functions.',
    constraints: [
      'Strictly read-only: no ticket creation, workflow, status changes or write-back',
      'Sensitive data: enterprise SSO, least privilege, encryption and central audit logging',
      'Visibility scoped by department, group, queue and record attributes, not just app role',
      'Large attachments must never be public and must be streamed, not loaded into memory',
      'Zero data loss, with migration results that can be reconciled and audited'
    ],
    solution: 'An idempotent ETL pipeline (Step Functions orchestrating Glue and Lambda) splits metadata into PostgreSQL, attachments into encrypted S3 and search documents into OpenSearch, with checksum reconciliation. A React app calls a containerised Node.js API on ECS Fargate that enforces Entra ID sign-in and server-side, business-level RBAC.',
    decisions: [
      ['Split metadata, binaries and search', 'each store does one job: relational integrity, cheap object storage, fast filtering'],
      ['Entra ID as the single identity provider', 'avoids keeping the same users in two identity systems'],
      ['Server-side policy authorisation', 'department, queue and record rules are never left to UI hiding or token roles alone'],
      ['Short-lived pre-signed or streamed downloads', 'no public bucket URLs, and every download is audited with a correlation ID']
    ],
    tradeoff: 'Three managed data stores add cost and operational surface, accepted for search speed, scale and clean isolation of sensitive binaries.',
    blueprints: [{ src: 'assets/architect/diagrams/legacy-itsm-archival.webp', caption: 'ITSM extraction, archival store and containerised viewer apps on AWS' }],
    diagram: {
      nodes: [
        { id: 'users', label: 'Archive users', sub: 'React SPA', kind: 'client', x: 80, y: 110 },
        { id: 'src', label: 'Legacy ITSM', sub: 'Salesforce-based', kind: 'external', x: 80, y: 290 },
        { id: 'idp', label: 'Entra ID', sub: 'OIDC / MSAL', kind: 'external', x: 240, y: 50 },
        { id: 'edge', label: 'CloudFront + WAF', sub: 'API ingress', kind: 'gateway', x: 240, y: 170 },
        { id: 'etl', label: 'Step Functions', sub: 'Glue ETL + Lambda', kind: 'service', x: 240, y: 290 },
        { id: 'api', label: 'Node.js API', sub: 'ECS Fargate · RBAC', kind: 'service', x: 400, y: 170 },
        { id: 'recon', label: 'Reconciliation', sub: 'checksums · audit', kind: 'service', x: 400, y: 290 },
        { id: 'db', label: 'RDS PostgreSQL', sub: 'metadata · access', kind: 'data', x: 560, y: 70 },
        { id: 'os', label: 'OpenSearch', sub: 'search index', kind: 'data', x: 560, y: 190 },
        { id: 's3', label: 'S3 + KMS', sub: 'private attachments', kind: 'data', x: 560, y: 320 }
      ],
      edges: [['users', 'idp'], ['users', 'edge'], ['edge', 'api'], ['api', 'db'], ['api', 'os'], ['api', 's3'], ['src', 'etl'], ['etl', 'recon'], ['etl', 's3'], ['recon', 'db']]
    }
  },
  {
    id: 'invoice-workflow-refresh',
    title: 'Invoice Workflow Platform Modernisation',
    short: 'Invoice apps',
    category: 'modernisation',
    status: 'proposed',
    meta: 'Global agribusiness · 2026 · Solution Architect',
    tagline: 'Re-platforming three regional Salesforce invoice-processing apps into one cloud-native, role-driven web application on AWS.',
    tags: ['React + Node.js', 'Amazon EKS', 'Workflow state machine', 'Entra ID RBAC', 'DevSecOps'],
    problem: 'Three regional freight and invoice-processing modules on Salesforce ran multi-team approval flows (reception, matching, ERP approval, validation, final approval) and needed a technical refresh to a modern, supportable stack without redesigning the business process.',
    constraints: [
      'Technical refresh, not a redesign: existing business behaviour must be preserved',
      'Fixed 14-week schedule with design, SIT, UAT and go-live gates',
      'Live data migration with minimal downtime and zero data loss',
      'English / Spanish localisation and team-wise status visibility',
      'Integration with SAP, a document management system, Outlook and Power BI'
    ],
    solution: 'One React SPA (single URL, role-based menus) with shared list, detail and document-preview components over Node.js REST APIs running as replicated pods on EKS behind WAF and an API gateway. PostgreSQL holds the data, S3 the documents, secrets sit in a vault, and a scanned container pipeline deploys it.',
    decisions: [
      ['One app for all three modules', 'one patch cycle and shared components lower long-term operational risk'],
      ['Explicit status-transition matrix', 'team ownership per status captured from legacy behaviour, so the workflow stays identical'],
      ['Dedicated migration and reconciliation track', 'row-count and checksum checks plus a rehearsed blue/green cutover'],
      ['Security by design in the pipeline', 'SAST and image scanning before the registry, Entra ID and server-side RBAC from day one']
    ],
    tradeoff: 'A single combined application couples regional releases and widens the blast radius, accepted for lower operating cost and a single attack surface.',
    blueprints: [{ src: 'assets/architect/diagrams/invoice-workflow-refresh.webp', caption: 'Single combined invoice app on EKS with its CI/CD and scan gates' }],
    diagram: {
      nodes: [
        { id: 'users', label: 'Regional teams', sub: 'reception → approval', kind: 'client', x: 80, y: 120 },
        { id: 'idp', label: 'Entra ID', sub: 'authentication', kind: 'external', x: 240, y: 50 },
        { id: 'edge', label: 'WAF + gateway', sub: 'edge proxy', kind: 'gateway', x: 240, y: 170 },
        { id: 'cicd', label: 'CI/CD pipeline', sub: 'SAST · image scan', kind: 'gateway', x: 240, y: 310 },
        { id: 'spa', label: 'React SPA', sub: 'one URL · role menus', kind: 'client', x: 400, y: 100 },
        { id: 'api', label: 'Node.js APIs', sub: 'EKS · workflow', kind: 'service', x: 400, y: 220 },
        { id: 'vault', label: 'Secrets vault', sub: 'runtime secrets', kind: 'service', x: 400, y: 330 },
        { id: 'db', label: 'PostgreSQL', sub: 'invoices · audit', kind: 'data', x: 560, y: 70 },
        { id: 's3', label: 'Amazon S3', sub: 'invoice documents', kind: 'data', x: 560, y: 180 },
        { id: 'ext', label: 'ERP / DMS / Email', sub: 'SAP · Outlook', kind: 'external', x: 560, y: 290 }
      ],
      edges: [['users', 'idp'], ['users', 'edge'], ['edge', 'spa'], ['spa', 'api'], ['api', 'db'], ['api', 's3'], ['api', 'ext'], ['api', 'vault'], ['cicd', 'api']]
    }
  },
  {
    id: 'fabrication-replatform',
    title: 'Multi-plant Fabrication System Re-platform',
    short: 'Fabrication',
    category: 'modernisation',
    status: 'proposed',
    meta: 'Structural steel fabrication · 2026 · Solution Architect',
    tagline: 'One multi-plant web platform that keeps proven fabrication logic and retires a per-plant desktop stack.',
    tags: ['.NET Web API', 'React / React Native', 'SQL Server', 'Multi-plant tenancy', 'Message queue'],
    problem: 'A homegrown VB.NET desktop application ran the core fabrication process (loading, allocation, stock, production, dispatch) as a separate instance per plant, data was re-keyed across many tools (ERP, CAD, nesting, spreadsheets, email) and nobody had a live view of status.',
    constraints: [
      'Preserve proven fabrication rules, some known only to experienced users',
      'More plants coming, with no code or database copy per plant',
      'Contracts of up to ~160k pieces and hundreds of pieces fabricated a day',
      'ERP stays system of record for purchasing and finance; CAD stays upstream',
      'Shop floor keeps working through network or ERP outages'
    ],
    solution: 'One API-first web platform on a central database where every record carries a plant key, with a React workspace, an offline-capable React Native shop-floor app with QR stage scanning, and a queue-based integration service for ERP, CAD and nesting tools. Delivery is "move first, then improve", with a parallel run per plant before cutover.',
    decisions: [
      ['Plant key + row-level security in one database', 'new plants onboard through configuration, not new instances'],
      ['.NET Web API organised by business area', 'the shortest path from existing VB.NET logic'],
      ['Integration service with queue, retry and exception console', 'the core keeps working if ERP or CAD is briefly down'],
      ['Reporting on a separate data copy', 'dashboards never slow transactions']
    ],
    tradeoff: 'Rebuilding as-is first delays some improvements, but de-risks critical fabrication logic, which is tested against real cases before it changes.',
    diagram: {
      nodes: [
        { id: 'web', label: 'Web workspace', sub: 'React + TS', kind: 'client', x: 80, y: 80 },
        { id: 'mobile', label: 'Shop-floor app', sub: 'offline · QR scans', kind: 'client', x: 80, y: 220 },
        { id: 'api', label: 'Platform API', sub: '.NET · by domain', kind: 'gateway', x: 240, y: 150 },
        { id: 'core', label: 'Fabrication core', sub: 'allocate · stock', kind: 'service', x: 400, y: 60 },
        { id: 'integ', label: 'Integration svc', sub: 'queue + retry', kind: 'service', x: 400, y: 170 },
        { id: 'docs', label: 'Document store', sub: 'drawings · NC files', kind: 'data', x: 400, y: 290 },
        { id: 'db', label: 'SQL Server', sub: 'plant key + RLS', kind: 'data', x: 560, y: 60 },
        { id: 'erp', label: 'SAP ECC', sub: 'purchasing · stock', kind: 'external', x: 560, y: 170 },
        { id: 'cad', label: 'CAD / nesting', sub: 'BOM · nests', kind: 'external', x: 560, y: 290 }
      ],
      edges: [['web', 'api'], ['mobile', 'api'], ['api', 'core'], ['api', 'integ'], ['api', 'docs'], ['core', 'db'], ['integ', 'erp'], ['integ', 'cad']]
    }
  },
  {
    id: 'wcf-to-azure',
    title: 'Legacy WCF Platform to Azure Cloud-Native',
    short: 'WCF to Azure',
    category: 'modernisation',
    status: 'proposed',
    meta: 'Integrated resort & hospitality · 2026 · Solution Architect',
    tagline: 'Re-platforming an on-premises WinForms / WCF customer-marketing and voucher system onto Azure PaaS as a like-for-like technical refresh.',
    tags: ['.NET 10', 'React', 'API Management', 'Azure Functions', 'Entra ID'],
    problem: 'A two-module customer-marketing and voucher platform built on .NET Framework WinForms and WCF ran on-premises, limiting scalability, resilience and long-term supportability.',
    constraints: [
      'Like-for-like refresh: preserve business functionality, no functional redesign',
      'Fixed commissioning window',
      'Must land in the client\'s Azure landing zone',
      'Keep integrations with the hotel PMS, revenue sync, notifications and Entra ID',
      'Continuity of operations during cutover'
    ],
    solution: 'WCF services re-platformed as REST APIs on ASP.NET Core (.NET 10) and the thick client replaced by a React browser app, both behind Front Door / WAF and API Management, with Functions for scheduled jobs, Azure SQL, Redis and Blob for data, and Key Vault for secrets.',
    decisions: [
      ['WCF to REST on .NET 10', 'a long-term-supported runtime and standard HTTP integration'],
      ['WinForms to React', 'no desktop installs; browser access for all staff'],
      ['APIM + WAF entry', 'one governed front door for the UI and external system calls'],
      ['Functions for batch work', 'scheduled syncs and file drops decoupled from the API']
    ],
    tradeoff: 'A like-for-like scope defers UX and process improvements to keep migration risk low inside a fixed timeline.',
    blueprints: [{ src: 'assets/architect/diagrams/wcf-to-azure.webp', caption: 'Application layering of the re-platformed voucher system' }],
    diagram: {
      nodes: [
        { id: 'user', label: 'Staff browser', sub: 'SSO users', kind: 'client', x: 80, y: 190 },
        { id: 'fd', label: 'Front Door + WAF', sub: 'web entry', kind: 'gateway', x: 240, y: 100 },
        { id: 'idp', label: 'Entra ID', sub: 'SSO + roles', kind: 'gateway', x: 240, y: 190 },
        { id: 'apim', label: 'API Management', sub: 'REST entry', kind: 'gateway', x: 240, y: 280 },
        { id: 'web', label: 'React web app', sub: 'App Service', kind: 'client', x: 400, y: 60 },
        { id: 'api', label: '.NET 10 API', sub: 'App Service', kind: 'service', x: 400, y: 190 },
        { id: 'fn', label: 'Azure Functions', sub: 'scheduled jobs', kind: 'service', x: 400, y: 330 },
        { id: 'sql', label: 'Azure SQL', sub: '+ Redis cache', kind: 'data', x: 560, y: 100 },
        { id: 'blob', label: 'Blob storage', sub: 'files · CSV exchange', kind: 'data', x: 560, y: 190 },
        { id: 'ext', label: 'PMS & notify', sub: 'third-party systems', kind: 'external', x: 560, y: 280 }
      ],
      edges: [['user', 'fd'], ['user', 'idp'], ['user', 'apim'], ['fd', 'web'], ['apim', 'api'], ['fn', 'api'], ['api', 'sql'], ['api', 'blob'], ['api', 'ext']]
    }
  },
  {
    id: 'pass-approval-portal',
    title: 'Approval-Driven Pass Issuance Portal',
    short: 'Pass portal',
    category: 'modernisation',
    status: 'proposed',
    meta: 'Integrated resort & hospitality · 2026 · Solution Architect',
    tagline: 'A cloud-native rebuild of a low-code attraction-pass portal with a configurable multi-level approval engine and ticketing integration.',
    tags: ['ASP.NET Core', 'React', 'Workflow engine', 'Entra External ID', 'Zone-redundant DR'],
    problem: 'A low-code portal used to apply for, approve and issue attraction and tour-leader passes had to be replaced by a new system hosted in the client\'s own Azure cloud.',
    constraints: [
      'Rebuild, not migrate: only users, settings and master data are carried over',
      'Up to five configurable approval levels and many legacy business rules',
      'External tour guides sign in without corporate accounts',
      '99.9% availability target',
      'Ticketing integration only through a small set of published gateway APIs'
    ],
    solution: 'A React portal and ASP.NET Core API on zone-redundant Azure PaaS with paired-region DR: a rule-driven approval matrix, Entra ID for staff and Entra External ID email OTP for guides, and a resilient integration service over the ticketing APIs.',
    decisions: [
      ['Rule-driven approval matrix', 'new approval rules without code changes'],
      ['External ID with email OTP', 'self-registration for guides and no passwords to manage'],
      ['Retries, idempotency keys, rate-limit handling', 'safe pass issuance and voiding against ticketing'],
      ['Functions for background jobs', 'licence-expiry checks, reminders and status sync off the request path']
    ],
    tradeoff: 'A full rebuild costs more up front than a lift-and-shift, but removes the low-code platform dependency.',
    blueprints: [{ src: 'assets/architect/diagrams/pass-approval-portal.webp', caption: 'Target architecture v2 with external systems and one-time migration' }],
    diagram: {
      nodes: [
        { id: 'staff', label: 'Staff', sub: 'Entra ID SSO', kind: 'client', x: 80, y: 100 },
        { id: 'guide', label: 'Tour guides', sub: 'email OTP', kind: 'client', x: 80, y: 280 },
        { id: 'fd', label: 'Front Door + WAF', sub: 'secure entry', kind: 'gateway', x: 240, y: 190 },
        { id: 'web', label: 'React portal', sub: 'internal + external', kind: 'client', x: 400, y: 60 },
        { id: 'api', label: 'ASP.NET Core API', sub: 'workflow + rules', kind: 'service', x: 400, y: 190 },
        { id: 'fn', label: 'Azure Functions', sub: 'sync · reminders', kind: 'service', x: 400, y: 320 },
        { id: 'sql', label: 'Azure SQL', sub: 'zone-redundant', kind: 'data', x: 560, y: 90 },
        { id: 'blob', label: 'Blob storage', sub: 'licences · e-tickets', kind: 'data', x: 560, y: 190 },
        { id: 'tix', label: 'Ticketing APIs', sub: 'via API gateway', kind: 'external', x: 560, y: 290 }
      ],
      edges: [['staff', 'fd'], ['guide', 'fd'], ['fd', 'web'], ['fd', 'api'], ['api', 'fn'], ['api', 'sql'], ['api', 'blob'], ['api', 'tix'], ['fn', 'tix']]
    }
  },
  {
    id: 'modernise',
    title: 'Legacy Web Platform Modernisation',
    short: 'Modernisation',
    category: 'modernisation',
    status: 'delivered',
    meta: 'Enterprise healthcare · 2021 - 2023 · Senior Software Engineer',
    tagline: 'Replacing a legacy system piece by piece, while it stays in production.',
    tags: ['Strangler fig', '.NET', 'CI/CD', 'Release management'],
    problem: 'A business-critical .NET web platform had legacy components that were hard to change and risky to release, slowing down every new feature.',
    constraints: [
      'Regulated domain: no big-bang rewrite, no downtime',
      'Several product versions live at once',
      'Legacy and new code must share data during the transition',
      'Production incidents still need fast fixes along the way'
    ],
    solution: 'An incremental, strangler-fig migration: a routing layer sends each capability to either the legacy module or its new .NET replacement, adapters keep both sides consistent, and CI/CD pipelines make every step small and reversible.',
    decisions: [
      ['Routing facade in front of both worlds', 'capabilities move one at a time, invisible to users'],
      ['Integration adapters', 'new services never depend on legacy internals directly'],
      ['Automated build, test and deploy', 'frequent, low-risk releases across versions'],
      ['Retire legacy only after parity', 'old paths are removed once the new path is proven']
    ],
    tradeoff: 'Running old and new side by side costs extra effort for a while, in return for never betting the business on a single cut-over.',
    diagram: {
      nodes: [
        { id: 'users', label: 'Web clients', sub: 'end users', kind: 'client', x: 80, y: 190 },
        { id: 'facade', label: 'Routing facade', sub: 'strangler', kind: 'gateway', x: 240, y: 190 },
        { id: 'legacy', label: 'Legacy modules', sub: 'shrinking', kind: 'external', x: 400, y: 70 },
        { id: 'svc', label: 'New .NET services', sub: 'growing', kind: 'service', x: 400, y: 190 },
        { id: 'adapt', label: 'Adapters', sub: 'anti-corruption', kind: 'service', x: 400, y: 310 },
        { id: 'db', label: 'Database', sub: 'shared, then split', kind: 'data', x: 560, y: 130 },
        { id: 'ci', label: 'CI/CD', sub: 'build · deploy', kind: 'gateway', x: 560, y: 300 }
      ],
      edges: [
        ['users', 'facade'], ['facade', 'legacy'], ['facade', 'svc'],
        ['svc', 'adapt'], ['adapt', 'legacy'], ['legacy', 'db'], ['svc', 'db'],
        ['ci', 'svc'], ['ci', 'adapt']
      ]
    }
  },
  {
    id: 'sap-extraction-gateway',
    title: 'Governed SAP Data-Extraction API',
    short: 'SAP gateway',
    category: 'integration',
    status: 'proposed',
    meta: 'Specialty materials manufacturer · 2026 · Solution Architect',
    tagline: 'Replacing a licensed, machine-bound SAP connector for analytics workflows with a central, audited REST API on the SAP RFC SDK.',
    tags: ['SAP RFC SDK', 'Python', 'REST API', 'Connection pooling', 'Azure'],
    problem: 'Analytics workflows reached SAP through a paid connector installed on each machine, which could be locked for everyone by misuse and offered little audit visibility.',
    constraints: [
      'Limited concurrent SAP sessions per service account',
      'Large extracts must not degrade SAP during business hours',
      'Custom BAPIs and service accounts depend on the SAP Basis team',
      'Existing workflow logic and SAP data schema must stay unchanged',
      'Phase 1 runs on a single VM'
    ],
    solution: 'A Python wrapper on the RFC SDK exposed as a REST API. Requests pass key / OAuth validation and per-table authorisation, then go to a sync handler for small lookups or a job queue and worker pool for large pulls; a capped, pre-warmed RFC connection pool calls custom BAPIs, and every request is logged.',
    decisions: [
      ['RFC SDK wrapped as REST', 'no licence cost, and any HTTP-capable tool can consume it'],
      ['Capped pool over a few service accounts', 'protects SAP from overload, with stale-connection cleanup'],
      ['Custom BAPIs over generic table reads', 'no row-width limits on extraction'],
      ['Separate sync and async paths', 'large pulls never block quick lookups']
    ],
    tradeoff: 'Phase 1 accepts a single-VM point of failure, with failover deferred to phase 2.',
    blueprints: [{ src: 'assets/architect/diagrams/sap-extraction-gateway.webp', caption: 'Consumer, security, API and RFC extraction layers in front of SAP' }],
    diagram: {
      nodes: [
        { id: 'des', label: 'Analysts', sub: 'desktop workflows', kind: 'client', x: 80, y: 100 },
        { id: 'srv', label: 'Scheduled jobs', sub: 'workflow server', kind: 'client', x: 80, y: 280 },
        { id: 'gw', label: 'Secure entry', sub: 'API key / OAuth', kind: 'gateway', x: 240, y: 190 },
        { id: 'api', label: 'REST API layer', sub: 'validate · authorise', kind: 'service', x: 400, y: 80 },
        { id: 'q', label: 'Job queue', sub: 'async workers', kind: 'service', x: 400, y: 190 },
        { id: 'pool', label: 'RFC pool', sub: 'pre-warmed · capped', kind: 'service', x: 400, y: 300 },
        { id: 'log', label: 'Audit database', sub: 'request log', kind: 'data', x: 560, y: 90 },
        { id: 'blob', label: 'Blob storage', sub: 'large extracts', kind: 'data', x: 560, y: 200 },
        { id: 'sap', label: 'SAP', sub: 'custom BAPIs', kind: 'external', x: 560, y: 310 }
      ],
      edges: [['des', 'gw'], ['srv', 'gw'], ['gw', 'api'], ['api', 'q'], ['q', 'pool'], ['api', 'log'], ['q', 'blob'], ['pool', 'sap']]
    }
  },
  {
    id: 'cross-tenant-sharing',
    title: 'Secure Cross-Tenant Module Sharing',
    short: 'Guest access',
    category: 'integration',
    status: 'proposed',
    meta: 'Procurement & spend analytics SaaS · 2026 · Solution Architect',
    tagline: 'Identity-backed shareable links that let internal and external users open a single analytics module without breaking the existing SSO model.',
    tags: ['Entra ID', 'B2B guest access', 'RBAC', '.NET 8', 'Audit logging'],
    problem: 'Stakeholders needed to share one analytics module with specific people, including users from other organisations, without opening up the whole application.',
    constraints: [
      'Must not break the existing Entra ID SSO model',
      'Support same-tenant and cross-domain external users',
      'Follow the enterprise standard for guest identities',
      'Access scoped per module and per user, with expiry and full audit'
    ],
    solution: 'A multi-tenant app registration with Entra B2B guest invitations. Owners generate a parameterised module link; an API middleware validates tenant, issuer, audience, expiry and the user-to-module mapping before serving the module, and logs every access.',
    decisions: [
      ['B2B guests over anonymous links', 'every access is tied to a real, revocable identity'],
      ['Middleware gatekeeper', 'token claims and app-level RBAC checked on every request'],
      ['Owner / editor / viewer roles', 'fine-grained rights per shared link'],
      ['Access tracking table', 'an auditable record of who used which link and when']
    ],
    tradeoff: 'Guest invitation and consent add onboarding friction compared with anonymous links, in exchange for identity-backed, auditable access.',
    diagram: {
      nodes: [
        { id: 'int', label: 'Internal user', sub: 'same tenant', kind: 'client', x: 80, y: 100 },
        { id: 'ext', label: 'External guest', sub: 'cross-domain', kind: 'client', x: 80, y: 280 },
        { id: 'web', label: 'React web app', sub: 'share dialog', kind: 'gateway', x: 240, y: 100 },
        { id: 'idp', label: 'Entra ID', sub: 'multi-tenant + B2B', kind: 'gateway', x: 240, y: 280 },
        { id: 'mw', label: 'Access middleware', sub: 'claims + module RBAC', kind: 'service', x: 400, y: 150 },
        { id: 'mod', label: 'Module APIs', sub: '.NET 8', kind: 'service', x: 400, y: 290 },
        { id: 'sql', label: 'SQL database', sub: 'links · mappings', kind: 'data', x: 560, y: 100 },
        { id: 'audit', label: 'Access audit', sub: 'tracking log', kind: 'data', x: 560, y: 240 }
      ],
      edges: [['int', 'web'], ['ext', 'web'], ['web', 'idp'], ['web', 'mw'], ['idp', 'mw'], ['mw', 'mod'], ['mw', 'sql'], ['mw', 'audit']]
    }
  },
  {
    id: 'db-change-monitoring',
    title: 'Enterprise Database Change Monitoring',
    short: 'DB audit',
    category: 'integration',
    status: 'proposed',
    meta: 'Steel manufacturer · 2026 · Solution Architect',
    tagline: 'A tamper-evident, queryable audit trail of every data change across production SQL Server instances.',
    tags: ['SQL Server CDC', 'Extended Events', 'React', 'Background workers', 'Hash-chain audit'],
    problem: 'Compliance and IT audit teams needed to see who changed what in production databases, including failed operations, with dashboards, alerts and reports, but no central audit trail existed.',
    constraints: [
      'Only database-level data changes in scope',
      'Short go-live window and a one-time build',
      'Multi-year retention: current year hot, older years still queryable',
      'Audit data on a separate server; the SQL Server version has no native ledger tables',
      'Tables switched on and off per database from the UI'
    ],
    solution: 'Native SQL Server CDC and Extended Events read by background worker services into a dedicated audit repository, with a REST API and React portal for dashboards, reports, alert rules and RBAC.',
    decisions: [
      ['CDC over triggers or a commercial tool', 'log-based and outside the transaction path, with no recurring licence'],
      ['Hash-chained rows, no update or delete rights', 'tamper evidence without ledger tables'],
      ['Partitioned, tiered audit store', 'years of history stay queryable without restores'],
      ['MVP-first delivery', 'core capture, one dashboard and top reports first to protect the date']
    ],
    tradeoff: 'Custom tamper evidence and reporting take more build effort than an off-the-shelf audit tool, in exchange for exact fit and no licence cost.',
    diagram: {
      nodes: [
        { id: 'users', label: 'Audit users', sub: 'compliance · IT', kind: 'client', x: 80, y: 190 },
        { id: 'ui', label: 'React portal', sub: 'IIS-hosted', kind: 'client', x: 240, y: 190 },
        { id: 'api', label: 'Backend API', sub: 'REST + RBAC', kind: 'service', x: 400, y: 100 },
        { id: 'alert', label: 'Alert engine', sub: 'rules + email', kind: 'service', x: 400, y: 190 },
        { id: 'worker', label: 'CDC / XE workers', sub: 'background jobs', kind: 'service', x: 400, y: 280 },
        { id: 'audit', label: 'Audit repository', sub: 'dedicated SQL server', kind: 'data', x: 560, y: 100 },
        { id: 'prod', label: 'Production SQL', sub: 'CDC enabled', kind: 'external', x: 560, y: 280 }
      ],
      edges: [['users', 'ui'], ['ui', 'api'], ['api', 'audit'], ['prod', 'worker'], ['worker', 'audit'], ['worker', 'alert']]
    }
  },
  {
    id: 'driver-gps',
    title: 'Driver Marketplace & Live GPS Tracking',
    short: 'Fleet & GPS',
    category: 'integration',
    status: 'proposed',
    meta: 'Public-sector logistics platform · 2026 · Solution Architect',
    tagline: 'Driver discovery and push-based live vehicle tracking added to a multi-tenant logistics platform.',
    tags: ['Node.js / Express', 'React', 'MongoDB', 'Adapter pattern', 'Push ingestion'],
    problem: 'A state logistics platform connecting transporters, traders and drivers had no driver discovery and no live vehicle tracking, which limited empty-carrier visibility and driver compliance checks.',
    constraints: [
      'Extend an existing React / Node.js / MongoDB app and its JWT auth',
      'Organisation-level tenant isolation, yet drivers discoverable across tenants',
      '~10k vehicles and simultaneous trips, with a GPS update every minute',
      'Mandatory security audit before go-live; audit logs on driver and device data',
      'A very aggressive delivery timeline'
    ],
    solution: 'Driver, GPS and utility modules added to the existing Express API: drivers self-register and are verified against the national licence registry, GPS positions are pushed in through a provider adapter and are live only during active trips, and route-safety data (tolls, EV charging, blackspots) is cached from national logistics APIs.',
    decisions: [
      ['Push model for GPS, no polling', 'providers post to an endpoint, which scales to 10k trips at one update a minute'],
      ['Adapter per GPS provider', 'new providers plug in behind one interface'],
      ['Licence verification at registration', 'expired licences rejected up front; sensitive fields masked in search'],
      ['Cached national reference data', 'fast lookups without calling external APIs every time']
    ],
    tradeoff: 'Reusing the existing stack fits the timeline but ties the new modules to its data and auth model, so phased delivery was recommended.',
    diagram: {
      nodes: [
        { id: 'web', label: 'Web portal', sub: 'transporters', kind: 'client', x: 80, y: 80 },
        { id: 'mobile', label: 'Driver app', sub: 'self-register', kind: 'client', x: 80, y: 220 },
        { id: 'api', label: 'Express API', sub: 'JWT · RBAC · tenants', kind: 'gateway', x: 240, y: 150 },
        { id: 'driver', label: 'Driver module', sub: 'onboard · search', kind: 'service', x: 400, y: 50 },
        { id: 'gps', label: 'GPS ingest', sub: 'provider adapters', kind: 'service', x: 400, y: 150 },
        { id: 'util', label: 'Utility module', sub: 'tolls · EV · safety', kind: 'service', x: 400, y: 250 },
        { id: 'mongo', label: 'MongoDB', sub: 'tenant-isolated', kind: 'data', x: 560, y: 50 },
        { id: 'licence', label: 'Licence registry', sub: 'verification', kind: 'external', x: 560, y: 140 },
        { id: 'gpsprov', label: 'GPS providers', sub: 'push · 1 / min', kind: 'external', x: 560, y: 230 },
        { id: 'ref', label: 'Logistics APIs', sub: 'national data', kind: 'external', x: 560, y: 320 }
      ],
      edges: [['web', 'api'], ['mobile', 'api'], ['api', 'driver'], ['api', 'gps'], ['api', 'util'], ['driver', 'mongo'], ['driver', 'licence'], ['gpsprov', 'gps'], ['gps', 'mongo'], ['util', 'ref']]
    }
  },
  {
    id: 'drawing-search',
    title: 'Engineering Drawing Search Platform',
    short: 'Drawing search',
    category: 'integration',
    status: 'proposed',
    meta: 'Global chemicals manufacturer · 2026 · Solution Architect',
    tagline: 'A metadata-indexed search portal for engineering drawings, replacing ERP look-ups and file-explorer hunting.',
    tags: ['React', 'SQL Server', 'Azure App Service', 'Entra ID', 'Metadata indexing'],
    problem: 'Thousands of engineering drawings exported from a legacy ERP sat on a shared network drive; people found them through Windows file search, which depended on naming conventions and on what experienced staff remembered.',
    constraints: [
      'ERP metadata available only as a spreadsheet export',
      'Mixed formats: DWG, PDF, TIFF and text',
      'Must support both on-premises and Azure deployment',
      'Unknown data quality: duplicates, gaps and unmatched records must surface first',
      'Leave room for future NLP / AI search'
    ],
    solution: 'Two phases. Phase 1 imports ERP metadata and scans the file share into SQL Server, maps records to files and reports matched, unmatched and duplicate records. Phase 2 adds a React search UI and API behind enterprise SSO, deployable on-premises or on Azure (App Service, Key Vault, file storage, SQL).',
    decisions: [
      ['Data foundation before UI', 'a validated metadata mapping de-risks the search experience'],
      ['Metadata-driven search in SQL', 'fast retrieval with no dependence on file names'],
      ['Twin deployment blueprints', 'the client can choose on-premises or Azure without a redesign'],
      ['Enterprise SSO', 'reuses existing identity for access control']
    ],
    tradeoff: 'Phasing delays the user-facing search, but avoids building a UI on top of unreliable metadata.',
    blueprints: [{ src: 'assets/architect/diagrams/drawing-search.webp', caption: 'Top-level architecture on Azure' }],
    diagram: {
      nodes: [
        { id: 'users', label: 'Engineers', sub: 'browser', kind: 'client', x: 80, y: 150 },
        { id: 'idp', label: 'Identity', sub: 'Entra ID SSO', kind: 'gateway', x: 240, y: 50 },
        { id: 'web', label: 'React web app', sub: 'search UI', kind: 'client', x: 240, y: 150 },
        { id: 'erp', label: 'ERP metadata', sub: 'spreadsheet export', kind: 'external', x: 240, y: 310 },
        { id: 'api', label: 'Search API', sub: 'Python / Node.js', kind: 'service', x: 400, y: 150 },
        { id: 'etl', label: 'Indexing job', sub: 'scan · map · report', kind: 'service', x: 400, y: 310 },
        { id: 'db', label: 'SQL repository', sub: 'metadata + index', kind: 'data', x: 560, y: 90 },
        { id: 'files', label: 'Drawing share', sub: 'DWG · PDF · TIFF', kind: 'data', x: 560, y: 230 }
      ],
      edges: [['users', 'idp'], ['users', 'web'], ['web', 'api'], ['api', 'db'], ['api', 'files'], ['erp', 'etl'], ['etl', 'files'], ['etl', 'db']]
    }
  },
  {
    id: 'amcs',
    title: 'Automated Malware Classification',
    short: 'Security',
    category: 'integration',
    status: 'delivered',
    meta: 'Quick Heal Technologies · 2013 - 2014 · Designer & Developer',
    tagline: 'AMCS: from a manual research queue to an automated pipeline.',
    tags: ['Python', 'Perl', 'MySQL', 'Sandboxing'],
    problem: 'The Threat Research team received far more suspicious samples than analysts could classify by hand, which slowed down detection updates.',
    constraints: [
      'Samples are hostile: anything executed must stay isolated',
      'Built with the team\'s existing tools: Python, Perl and MySQL',
      'Analysts need to review and override automated verdicts',
      'Must fit into the existing detection and patch workflow'
    ],
    solution: 'A staged pipeline: samples are queued, analysed statically, run in isolated simulation environments to capture behaviour, then classified and clustered, with results stored for analysts to review.',
    decisions: [
      ['Pipeline of independent stages', 'each stage can be scaled, rerun or improved on its own'],
      ['Static before dynamic analysis', 'cheap checks first, so sandbox time goes to samples that need it'],
      ['Isolated simulation environments', 'malicious behaviour observed safely and reproducibly'],
      ['Analyst console over MySQL', 'humans stay in the loop for edge cases']
    ],
    tradeoff: 'Dynamic analysis is slow and resource-heavy, so it is reserved for samples static analysis cannot settle.',
    diagram: {
      nodes: [
        { id: 'feeds', label: 'Sample feeds', sub: 'submissions', kind: 'external', x: 80, y: 110 },
        { id: 'queue', label: 'Ingestion', sub: 'queue · dedupe', kind: 'gateway', x: 240, y: 110 },
        { id: 'static', label: 'Static analysis', sub: 'signatures · PE', kind: 'service', x: 400, y: 50 },
        { id: 'dynamic', label: 'Simulation', sub: 'isolated sandbox', kind: 'service', x: 400, y: 170 },
        { id: 'classify', label: 'Classifier', sub: 'clustering', kind: 'service', x: 560, y: 110 },
        { id: 'db', label: 'MySQL', sub: 'verdicts · features', kind: 'data', x: 400, y: 310 },
        { id: 'console', label: 'Analyst console', sub: 'review · override', kind: 'client', x: 160, y: 310 }
      ],
      edges: [
        ['feeds', 'queue'], ['queue', 'static'], ['queue', 'dynamic'],
        ['static', 'classify'], ['dynamic', 'classify'], ['classify', 'db'], ['db', 'console']
      ]
    }
  },
  {
    id: 'demand-response',
    title: 'Behavioural Demand Response Platform',
    short: 'Demand response',
    category: 'platforms',
    status: 'proposed',
    meta: 'Power distribution utility · 2025 · Solution Architect',
    tagline: 'A consumer app and analytics platform that rewards households for cutting load at peak times.',
    tags: ['Azure', 'Microservices', 'ML baselining', 'Push notifications', 'Integration layer'],
    problem: 'A large power distribution utility had to run a regulator-mandated behavioural demand response programme that rewards consumers for voluntary load reduction, covering enrolment, event management, baseline computation and incentive crediting across existing metering and billing systems.',
    constraints: [
      'Hundreds of thousands of consumers and high concurrency during events, with sub-2-second responses',
      '99.9% availability with tight recovery-time and recovery-point targets',
      'Data residency in India, strong encryption, MFA and RBAC',
      'Integrate with existing meter data, head-end, SAP billing, CRM and messaging systems',
      'Event baselines computed within minutes, with a tamper-proof audit trail'
    ],
    solution: 'An Azure-hosted mobile and web platform: a load-balanced, stateless REST tier, an admin portal for events and measurement & verification, a separate analytics engine for baselines and incentives, and an integration layer that pulls meter data in and posts incentive credits to billing.',
    decisions: [
      ['Stateless REST tier behind a load balancer', 'scales out for event-time spikes'],
      ['Analytics engine separate from the transactional API', 'baseline and ML jobs never slow consumer requests'],
      ['Dedicated integration layer, MQTT-ready', 'isolates legacy utility interfaces and leaves room for IoT'],
      ['Redis cache in front of SQL', 'fast reads for live consumption and event dashboards']
    ],
    tradeoff: 'More moving parts than a monolith, accepted to meet the availability and peak-event scaling targets.',
    blueprints: [{ src: 'assets/architect/diagrams/demand-response.webp', caption: 'Block diagram: compute, data, analytics and push channels' }],
    diagram: {
      nodes: [
        { id: 'mobile', label: 'Consumer app', sub: 'Android · iOS', kind: 'client', x: 80, y: 120 },
        { id: 'admin', label: 'Admin portal', sub: 'events · EM&V', kind: 'client', x: 80, y: 260 },
        { id: 'lb', label: 'Load balancer', sub: 'Azure', kind: 'gateway', x: 240, y: 190 },
        { id: 'analytics', label: 'Analytics engine', sub: 'baseline + ML', kind: 'service', x: 400, y: 70 },
        { id: 'api', label: 'REST API tier', sub: 'event orchestration', kind: 'service', x: 400, y: 190 },
        { id: 'integ', label: 'Integration', sub: 'REST · SOAP · MQTT', kind: 'gateway', x: 400, y: 310 },
        { id: 'db', label: 'SQL + Redis', sub: 'consumers · events', kind: 'data', x: 560, y: 70 },
        { id: 'push', label: 'Push / SMS', sub: 'APNs · FCM · SMS', kind: 'external', x: 560, y: 190 },
        { id: 'utility', label: 'Utility systems', sub: 'meters · SAP · CRM', kind: 'external', x: 560, y: 310 }
      ],
      edges: [['mobile', 'lb'], ['admin', 'lb'], ['lb', 'api'], ['api', 'analytics'], ['api', 'integ'], ['api', 'db'], ['analytics', 'db'], ['api', 'push'], ['integ', 'utility']]
    }
  },
  {
    id: 'vendor-contracts',
    title: 'Vendor & Contract Management System',
    short: 'Vendor mgmt',
    category: 'platforms',
    status: 'proposed',
    meta: 'Public-sector payments bank · 2025 · Solution Architect',
    tagline: 'Open-source microservices that move a bank from manual vendor tracking to a governed, auditable system.',
    tags: ['Django REST', 'React + TypeScript', 'PostgreSQL', 'Microservices', 'Docker'],
    problem: 'Vendor contracts, SLAs, penalties, invoices and outsourcing reviews ran through manual, fragmented processes, with no single source of truth for vendor data and limited MIS reporting.',
    constraints: [
      'Open-source stack only, no proprietary licensing',
      'On-premises in the bank data centre',
      'Bank security clearance: VAPT, SAST / DAST, OWASP Top 10, encryption everywhere',
      'Full audit trail on contracts and data changes',
      'Integrate with ERP, payment status, document management and LDAP / AD'
    ],
    solution: 'A React + TypeScript front end behind an Nginx gateway, with independent Django REST services for user access, contracts, vendors, invoices, reporting and documents. Services talk over REST, gRPC and a message broker, each owns its own PostgreSQL schema, and everything ships as containers through CI/CD.',
    decisions: [
      ['Service per domain, schema per service', 'data isolation and independent scaling'],
      ['Message broker between services', 'penalty, document and reporting flows decoupled from transactions'],
      ['Docker Compose now, Kubernetes-ready', 'fits bank-provided servers today and scales later'],
      ['API-first integration with OAuth2 / JWT', 'clean push of vendor masters to ERP and payment status back']
    ],
    tradeoff: 'Microservices add operational overhead for a modest user base, accepted for module isolation and growth headroom, with a Compose-first deployment to keep operations simple.',
    blueprints: [{ src: 'assets/architect/diagrams/vendor-contracts.webp', caption: 'On-premises deployment topology' }],
    diagram: {
      nodes: [
        { id: 'fe', label: 'React front end', sub: 'React + TS', kind: 'client', x: 80, y: 190 },
        { id: 'gw', label: 'API gateway', sub: 'Nginx · OAuth2', kind: 'gateway', x: 240, y: 190 },
        { id: 'uam', label: 'Access service', sub: 'RBAC · LDAP / AD', kind: 'service', x: 400, y: 50 },
        { id: 'contract', label: 'Contract service', sub: 'SLA · penalties', kind: 'service', x: 400, y: 140 },
        { id: 'vendor', label: 'Vendor service', sub: 'profiles · risk', kind: 'service', x: 400, y: 230 },
        { id: 'invoice', label: 'Invoice service', sub: 'intake · deductions', kind: 'service', x: 400, y: 320 },
        { id: 'pg', label: 'PostgreSQL', sub: 'schema per service', kind: 'data', x: 560, y: 90 },
        { id: 'broker', label: 'Message broker', sub: 'async events', kind: 'gateway', x: 560, y: 210 },
        { id: 'erp', label: 'ERP / payments', sub: 'REST integration', kind: 'external', x: 560, y: 320 }
      ],
      edges: [['fe', 'gw'], ['gw', 'uam'], ['gw', 'contract'], ['gw', 'vendor'], ['gw', 'invoice'], ['uam', 'pg'], ['contract', 'pg'], ['contract', 'broker'], ['vendor', 'broker'], ['invoice', 'erp']]
    }
  },
  {
    id: 'channel-loyalty',
    title: 'Channel Partner Loyalty & Service App',
    short: 'Loyalty app',
    category: 'platforms',
    status: 'delivered',
    meta: 'Pump manufacturer · 2025 - 2026 · Solution Architect',
    tagline: 'A mobile and web platform for installer loyalty, schemes, installations and KYC.',
    tags: ['Flutter', '.NET', 'SQL Server', 'Push notifications', 'eKYC'],
    problem: 'A manufacturer needed one platform for its installer network (onboarding, schemes and incentives, e-warranty scans, installations) and for internal sales, finance and service teams, with fraud controls on reward payouts.',
    constraints: [
      'On-premises hosting behind a firewall',
      'Must work alongside existing internal services and apps',
      'Identity verification via Aadhaar OTP or DigiLocker, never called directly from the app',
      'Fraud rules on scanning and payouts: limits, blocking, payment hold and release'
    ],
    solution: 'A Flutter mobile app and web portal behind a firewall call .NET APIs on IIS backed by SQL Server and file storage; the backend owns push notifications, payouts, eKYC and calls to existing internal services.',
    decisions: [
      ['External integrations only from the backend', 'credentials, consent and audit stay server-side'],
      ['Hybrid KYC: Aadhaar OTP first, DigiLocker fallback', 'the easiest journey for most users'],
      ['One .NET API for mobile and web', 'a single home for business rules, fraud checks and schedulers'],
      ['Push notifications plus admin broadcast', 'a direct channel to installers for schemes and announcements']
    ],
    tradeoff: 'On-prem hosting keeps data in-house but puts scaling and patching on the internal IT team.',
    blueprints: [{ src: 'assets/architect/diagrams/channel-loyalty.webp', caption: 'On-premises block diagram with internal and third-party services' }],
    diagram: {
      nodes: [
        { id: 'mobile', label: 'Installers', sub: 'Flutter app', kind: 'client', x: 80, y: 100 },
        { id: 'web', label: 'Business users', sub: 'web portal', kind: 'client', x: 80, y: 260 },
        { id: 'fw', label: 'Firewall', sub: 'secure entry', kind: 'gateway', x: 240, y: 190 },
        { id: 'pay', label: 'Payout gateway', sub: 'reward transfers', kind: 'external', x: 240, y: 330 },
        { id: 'api', label: '.NET API', sub: 'IIS-hosted', kind: 'service', x: 400, y: 190 },
        { id: 'kyc', label: 'eKYC provider', sub: 'Aadhaar · DigiLocker', kind: 'external', x: 400, y: 330 },
        { id: 'push', label: 'APNs / FCM', sub: 'push', kind: 'external', x: 560, y: 60 },
        { id: 'sql', label: 'SQL Server', sub: 'data layer', kind: 'data', x: 560, y: 150 },
        { id: 'files', label: 'File storage', sub: 'documents', kind: 'data', x: 560, y: 240 },
        { id: 'ext', label: 'Internal services', sub: 'existing systems', kind: 'external', x: 560, y: 330 }
      ],
      edges: [['mobile', 'fw'], ['web', 'fw'], ['fw', 'api'], ['api', 'sql'], ['api', 'files'], ['api', 'push'], ['api', 'ext'], ['api', 'kyc'], ['api', 'pay']]
    }
  },
  {
    id: 'warehouse-scanner',
    title: 'Offline Warehouse Scanning App',
    short: 'Warehouse',
    category: 'platforms',
    status: 'proposed',
    meta: 'Textile manufacturer · 2026 · Solution Architect',
    tagline: 'A native Android replacement for end-of-life Windows CE scanners, with the SAP file exchange left unchanged.',
    tags: ['Kotlin', 'Jetpack Compose', 'Room (SQLite)', 'Zebra DataWedge', 'Offline-first'],
    problem: 'Rack binning and pre-dispatch roll checks ran on end-of-life Windows CE handhelds; data was lost if a device failed and wrong-roll scans were easy to miss.',
    constraints: [
      'No warehouse network: fully offline operation',
      'SAP and its custom programs stay unchanged, so files must be byte-compatible',
      'Use the dedicated hardware scanner, not the camera',
      'Avoid lock-in to one device brand'
    ],
    solution: 'A native Kotlin app where a local Room database is the source of truth and sessions are saved after every scan; a pluggable scanner layer (DataWedge, vendor SDK or camera) feeds it, and text files move to SAP over USB or optional SFTP / email.',
    decisions: [
      ['Local DB as truth, files only for exchange', 'no data loss on close, reboot or battery swap'],
      ['Scanner abstraction layer', 'other scanner brands or phone cameras through settings'],
      ['Three distinct alerts: match, duplicate, wrong roll', 'operators know the result without looking at the screen'],
      ['File interface over direct SAP integration', 'zero change to SAP and it fits the offline floor']
    ],
    tradeoff: 'File-based exchange keeps SAP untouched, but updates are not real-time.',
    diagram: {
      nodes: [
        { id: 'op', label: 'Operators', sub: 'rugged handheld', kind: 'client', x: 80, y: 190 },
        { id: 'scan', label: 'Scanner layer', sub: 'DataWedge · ML Kit', kind: 'gateway', x: 240, y: 190 },
        { id: 'app', label: 'Kotlin app', sub: 'Compose · offline', kind: 'service', x: 400, y: 190 },
        { id: 'sap', label: 'SAP programs', sub: 'unchanged import', kind: 'external', x: 400, y: 330 },
        { id: 'db', label: 'Room (SQLite)', sub: 'sessions · scans', kind: 'data', x: 560, y: 90 },
        { id: 'files', label: 'Text files', sub: 'SAP exchange format', kind: 'data', x: 560, y: 190 },
        { id: 'pc', label: 'PC transfer', sub: 'USB · SFTP · email', kind: 'external', x: 560, y: 330 }
      ],
      edges: [['op', 'scan'], ['scan', 'app'], ['app', 'db'], ['app', 'files'], ['files', 'pc'], ['pc', 'sap']]
    }
  },
  {
    id: 'cv-portal',
    title: 'Bid CV Management Portal',
    short: 'CV portal',
    category: 'platforms',
    status: 'delivered',
    meta: 'Engineering services · Solution Architect',
    tagline: 'Governed CV capture, approval and publishing for bid teams on Azure.',
    tags: ['Azure App Service', '.NET 9', 'API Management', 'Application Gateway', 'Key Vault'],
    problem: 'Bid teams collected and tailored staff CVs by hand, so approvals were slow and nobody could see each CV\'s status or owner.',
    constraints: [
      'Internal users only, reached over VPN',
      'Approval workflow and role-based access for users, power users, admins and viewers',
      'CVs must follow a corporate style guide',
      'Archive and purge of data required'
    ],
    solution: 'A web app and .NET 9 API on Azure App Service behind Application Gateway and WAF, using Azure SQL for CV data, Azure Files for photos and documents, Key Vault for secrets and Application Insights for monitoring, with notifications driving the approval flow.',
    decisions: [
      ['Application Gateway + WAF + service endpoints', 'private, inspected entry for an internal-only app'],
      ['APIM in front of the API', 'central policies and a clean contract for the front end'],
      ['Key Vault for all credentials', 'no secrets in app configuration'],
      ['Master / customised / published CV split', 'bid-specific edits never change the master record']
    ],
    tradeoff: 'Full PaaS networking costs more than a single web app, but is what internal-only access and governance require.',
    blueprints: [{ src: 'assets/architect/diagrams/cv-portal.webp', caption: 'Azure block diagram with private, inspected entry' }],
    diagram: {
      nodes: [
        { id: 'users', label: 'Bid teams', sub: 'browser via VPN', kind: 'client', x: 80, y: 190 },
        { id: 'gw', label: 'App Gateway', sub: 'WAF', kind: 'gateway', x: 240, y: 190 },
        { id: 'fe', label: 'Web front end', sub: 'App Service', kind: 'client', x: 400, y: 80 },
        { id: 'api', label: '.NET 9 API', sub: 'App Service + APIM', kind: 'service', x: 400, y: 200 },
        { id: 'sql', label: 'Azure SQL', sub: 'CV data', kind: 'data', x: 560, y: 60 },
        { id: 'files', label: 'Azure Files', sub: 'photos · documents', kind: 'data', x: 560, y: 150 },
        { id: 'kv', label: 'Key Vault', sub: 'secrets', kind: 'external', x: 560, y: 240 },
        { id: 'ai', label: 'App Insights', sub: 'monitoring', kind: 'external', x: 560, y: 330 }
      ],
      edges: [['users', 'gw'], ['gw', 'fe'], ['fe', 'api'], ['api', 'sql'], ['api', 'files'], ['api', 'kv'], ['api', 'ai']]
    }
  },
  {
    id: 'commerce',
    title: 'Multi-brand B2B & B2C Commerce',
    short: 'E-commerce',
    category: 'platforms',
    status: 'delivered',
    meta: 'DP World Dubai · 2019 - 2020 · Team Lead & Architect',
    tagline: 'Dubuy, Manasah and Sokoes: several storefronts, one commerce platform.',
    tags: ['Microservices', '.NET Core', 'NopCommerce', 'Angular', 'Ionic'],
    problem: 'The client wanted to launch several branded marketplaces serving both retail shoppers and business buyers, on web and mobile, without building and running a separate stack for each brand.',
    constraints: [
      'B2B and B2C pricing, ordering and approval flows on the same catalogue',
      'Requirements gathered onsite in the UAE with changing business priorities',
      'Integration with existing Oracle and SQL Server systems',
      'Web plus Android and iOS apps from a team of 7',
      'Fixed launch windows for each brand'
    ],
    solution: 'A shared commerce core split into focused services behind one API gateway. Every storefront and app is a thin client over the same APIs, so a new brand is configuration and theming rather than new backend code.',
    decisions: [
      ['Microservices around NopCommerce', 'kept proven catalogue and checkout logic while letting pricing and orders evolve independently'],
      ['Separate pricing service', 'isolated the B2B contract-pricing rules that changed most often'],
      ['Angular SPA + Ionic apps', 'one skill set and shared API contracts across web, Android and iOS'],
      ['Adapters for Oracle / SQL Server', 'kept legacy schemas out of the new domain model']
    ],
    tradeoff: 'More moving parts to deploy and monitor than a single NopCommerce install, accepted in exchange for launching new brands without forking the codebase.',
    diagram: {
      nodes: [
        { id: 'web', label: 'Angular SPA', sub: 'storefronts', kind: 'client', x: 80, y: 80 },
        { id: 'app', label: 'Ionic apps', sub: 'iOS · Android', kind: 'client', x: 80, y: 190 },
        { id: 'portal', label: 'B2B portal', sub: 'buyers · admin', kind: 'client', x: 80, y: 300 },
        { id: 'gw', label: 'API Gateway', sub: 'auth · routing', kind: 'gateway', x: 240, y: 190 },
        { id: 'catalog', label: 'Catalog', sub: 'NopCommerce core', kind: 'service', x: 400, y: 50 },
        { id: 'order', label: 'Cart & Orders', sub: 'service', kind: 'service', x: 400, y: 140 },
        { id: 'pricing', label: 'Pricing', sub: 'B2B / B2C rules', kind: 'service', x: 400, y: 230 },
        { id: 'identity', label: 'Identity', sub: 'users · roles', kind: 'service', x: 400, y: 320 },
        { id: 'sql', label: 'SQL Server', sub: 'commerce data', kind: 'data', x: 560, y: 100 },
        { id: 'erp', label: 'Oracle', sub: 'enterprise systems', kind: 'external', x: 560, y: 270 }
      ],
      edges: [
        ['web', 'gw'], ['app', 'gw'], ['portal', 'gw'],
        ['gw', 'catalog'], ['gw', 'order'], ['gw', 'pricing'], ['gw', 'identity'],
        ['catalog', 'sql'], ['order', 'sql'], ['identity', 'sql'], ['order', 'erp'], ['pricing', 'erp']
      ]
    }
  },
  {
    id: 'simplifyi3',
    title: 'Smart-City Asset Management SaaS',
    short: 'Smart city',
    category: 'platforms',
    status: 'delivered',
    meta: 'Epic Group LLC · 2016 - 2018 · Lead Product Developer',
    tagline: 'Simplify i3®: life-cycle asset management for municipalities.',
    tags: ['Multi-tenant SaaS', 'GIS', 'Offline mobile', '.NET'],
    problem: 'Municipalities and government bodies needed full life-cycle asset management, but traditional enterprise tools were too expensive and slow to roll out for their budgets and teams.',
    constraints: [
      'Low cost of entry: no per-customer infrastructure',
      'Strict separation of data between government customers',
      'Field crews working with patchy connectivity',
      'Assets must be located and managed on a map',
      'Small product team in Pune working with stakeholders in the USA'
    ],
    solution: 'A multi-tenant SaaS platform with a tenant-aware API layer, a web dashboard for office staff and a mobile field app that works offline and syncs work orders, inspections and photos when back online.',
    decisions: [
      ['Shared multi-tenant platform', 'one deployment serves every customer, which kept onboarding cost low'],
      ['Tenant context enforced in the API layer', 'data isolation handled in one place, not in every query'],
      ['Offline-first field app', 'crews capture inspections anywhere and sync later'],
      ['Separate file store for media', 'photos and documents stay out of the transactional database']
    ],
    tradeoff: 'Shared infrastructure means careful capacity planning and tenant-aware testing, accepted to keep the product affordable for smaller cities.',
    diagram: {
      nodes: [
        { id: 'dash', label: 'Web dashboard', sub: 'office staff', kind: 'client', x: 80, y: 100 },
        { id: 'field', label: 'Field app', sub: 'offline-first', kind: 'client', x: 80, y: 280 },
        { id: 'api', label: 'API layer', sub: 'tenant-aware', kind: 'gateway', x: 240, y: 190 },
        { id: 'assets', label: 'Asset registry', sub: 'life cycle', kind: 'service', x: 400, y: 50 },
        { id: 'work', label: 'Work orders', sub: 'inspections', kind: 'service', x: 400, y: 140 },
        { id: 'gis', label: 'GIS / Maps', sub: 'geo queries', kind: 'service', x: 400, y: 230 },
        { id: 'reports', label: 'Reporting', sub: 'KPIs · exports', kind: 'service', x: 400, y: 320 },
        { id: 'db', label: 'Tenant data', sub: 'relational DB', kind: 'data', x: 560, y: 120 },
        { id: 'files', label: 'File store', sub: 'photos · docs', kind: 'data', x: 560, y: 270 }
      ],
      edges: [
        ['dash', 'api'], ['field', 'api'],
        ['api', 'assets'], ['api', 'work'], ['api', 'gis'], ['api', 'reports'],
        ['assets', 'db'], ['work', 'db'], ['gis', 'db'], ['reports', 'db'], ['work', 'files']
      ]
    }
  },
  {
    id: 'axonator',
    title: 'No-code Field Workflow Platform',
    short: 'No-code',
    category: 'platforms',
    status: 'delivered',
    meta: 'Axonator Inc. · 2014 - 2016 · Product Developer',
    tagline: 'Axonator: business users build mobile workflows without writing code.',
    tags: ['Metadata-driven', 'iOS', 'Android', 'Offline sync'],
    problem: 'Enterprises wanted to digitise field processes such as inspections, audits and approvals, but every new form or workflow normally meant a development cycle and an app release.',
    constraints: [
      'Business users, not developers, design the forms and workflows',
      'Complex real-world logic: conditions, approvals, calculations',
      'Native apps on both iOS and Android',
      'Must keep working offline in the field',
      'New workflows go live without an app-store release'
    ],
    solution: 'A metadata-driven platform: a web designer saves forms and workflows as definitions, the native apps download and render them at runtime, and a server-side workflow engine runs approvals, notifications and integrations.',
    decisions: [
      ['Forms as data, not code', 'one generic renderer per platform, so a new workflow ships instantly'],
      ['Local SQLite store with a sync queue', 'full offline capture and conflict-aware upload'],
      ['Central workflow engine', 'business rules run in one place, consistent across devices'],
      ['Integration hooks', 'connect results to email and enterprise systems without custom builds']
    ],
    tradeoff: 'A generic renderer limits pixel-perfect custom screens, a deliberate choice in favour of speed and no-code flexibility.',
    diagram: {
      nodes: [
        { id: 'designer', label: 'Form designer', sub: 'no-code web', kind: 'client', x: 80, y: 80 },
        { id: 'apps', label: 'Native apps', sub: 'iOS · Android', kind: 'client', x: 80, y: 230 },
        { id: 'local', label: 'SQLite store', sub: 'offline queue', kind: 'data', x: 80, y: 330 },
        { id: 'defs', label: 'Definitions', sub: 'forms · flows', kind: 'service', x: 240, y: 80 },
        { id: 'sync', label: 'Sync API', sub: 'delta sync', kind: 'gateway', x: 240, y: 230 },
        { id: 'engine', label: 'Workflow engine', sub: 'rules · approvals', kind: 'service', x: 400, y: 160 },
        { id: 'notify', label: 'Notifications', sub: 'push · email', kind: 'service', x: 400, y: 300 },
        { id: 'db', label: 'Platform DB', sub: 'submissions', kind: 'data', x: 560, y: 90 },
        { id: 'integ', label: 'Integrations', sub: 'enterprise systems', kind: 'external', x: 560, y: 250 }
      ],
      edges: [
        ['designer', 'defs'], ['defs', 'db'], ['defs', 'sync'],
        ['apps', 'sync'], ['apps', 'local'],
        ['sync', 'engine'], ['engine', 'db'], ['engine', 'integ'], ['engine', 'notify']
      ]
    }
  }
];
