import { Box, Tabs, Tab } from "@mui/material";
import VisitReviewPreview from "../components/sales/VisitReviewPreview";
import {
  useEffect,
  useState,
} from "react";

import "../components/styles/SalesApp.css";

import Layout
  from "../components/layout/Layout";

import ChatWindow
  from "../components/chat/ChatWindow";

import ChatInput
  from "../components/ChatInput";

import SalesRecordingPanel
  from "../components/sales/SalesRecordingPanel";

import SalesCustomerSelector
  from "../components/sales/SalesCustomerSelector";

import SalesBusinessSnapshot
  from "../components/sales/SalesBusinessSnapshot";

import SalesContextPanel
  from "../components/sales/SalesContextPanel";

import SalesVisitPanel
  from "../components/sales/SalesVisitPanel";

import SalesVoicePlayer
  from "../components/sales/SalesVoicePlayer";


import {
  getCurrentUser,
} from "../services/authService";


import {
  sendSalesMessageStream,
} from "../services/salesChatApi";


import {
  synthesizeSalesVoiceSummary,
} from "../services/salesVoiceApi";


import {
  generateSalesBriefing,
} from "../services/salesBriefingApi";


import {
  createConversation,
  getConversations,
  getConversationMessages,
} from "../services/conversationApi";


import {
  uploadSalesRecording,
  transcribeSalesRecording,
} from "../services/salesRecordingApi";


import {
  getSalesCustomerSnapshot,
} from "../services/salesCustomerApi";


import {
  startSalesVisit,
  completeSalesVisit,
} from "../services/salesVisitApi";


// =========================================================
// SALES AGENT CONSTANTS
// =========================================================

const AGENT_ID =
  "SALES";


const ACTIVE_CONVERSATION_KEY =
  "sales-active-conversation";


// =========================================================
// INITIAL SALES MESSAGE
// =========================================================

const salesInitialMessage = {
  id:
    "sales-welcome",

  role:
    "ai",

  engine:
    "CHAT",

  text:
    "Hi! I'm your Sales Intelligence Agent. " +
    "Select a customer for a business snapshot, " +
    "or ask me a customer-specific sales question.",

  source:
    "GPT",

  status:
    "success",

  responseMode:
    "text",

  rows:
    [],

  keyInsights:
    [],

  suggestions:
    [],

  resolvedCustomer:
    null,
};


// =========================================================
// CREATE CONVERSATION TITLE
// =========================================================

function createConversationTitle(
  question,
  customer = null
) {

  const maximumLength =
    40;


  const cleanQuestion =
    String(
      question || ""
    ).trim();


  const customerName =
    String(
      customer?.bmd_name || ""
    ).trim();


  const sourceTitle =
    customerName
      ? `${customerName} - ${cleanQuestion}`
      : cleanQuestion;


  if (
    sourceTitle.length <=
    maximumLength
  ) {

    return sourceTitle;
  }


  return (
    `${sourceTitle.slice(
      0,
      maximumLength
    )}...`
  );
}


// =========================================================
// NORMALIZE ARRAY
// =========================================================

function normalizeArrayValue(
  value
) {

  if (
    Array.isArray(
      value
    )
  ) {

    return value;
  }


  if (
    typeof value ===
    "string"
  ) {

    try {

      const parsedValue =
        JSON.parse(
          value
        );


      return Array.isArray(
        parsedValue
      )
        ? parsedValue
        : [];


    } catch {

      return [];
    }
  }


  return [];
}


// =========================================================
// NORMALIZE OBJECT
// =========================================================

function normalizeObjectValue(
  value
) {

  if (
    value &&
    typeof value ===
      "object" &&
    !Array.isArray(
      value
    )
  ) {

    return value;
  }


  if (
    typeof value ===
    "string"
  ) {

    try {

      const parsedValue =
        JSON.parse(
          value
        );


      if (
        parsedValue &&
        typeof parsedValue ===
          "object" &&
        !Array.isArray(
          parsedValue
        )
      ) {

        return parsedValue;
      }


      return null;


    } catch {

      return null;
    }
  }


  return null;
}


// =========================================================
// NORMALIZE CUSTOMER
// =========================================================

function normalizeCustomer(
  customer
) {

  if (
    !customer ||
    typeof customer !==
      "object"
  ) {

    return null;
  }


  const bmdCode =
    String(
      customer.bmd_code ??
      customer.BMDCode ??
      ""
    ).trim();


  const bmdName =
    String(
      customer.bmd_name ??
      customer.BMDName ??
      ""
    ).trim();


  if (
    !bmdCode
  ) {

    return null;
  }


  return {
    bmd_code:
      bmdCode,

    bmd_name:
      bmdName,
  };
}


// =========================================================
// NORMALIZE HISTORY MESSAGE
// =========================================================

function normalizeHistoryMessage(
  message
) {

  const role = (
    message.MessageRole ??
    message.message_role ??
    ""
  ).toUpperCase();


  const responsePayload =
    normalizeObjectValue(
      message.ResponsePayload ??
      message.response_payload ??
      null
    );


  const rows =
    normalizeArrayValue(
      responsePayload?.rows ??
      message.Rows ??
      message.rows
    );


  const generatedQuery =
    responsePayload?.generated_sql ??
    responsePayload?.executed_sql ??
    message.GeneratedQuery ??
    message.generated_query ??
    null;


  const explicitEngine =
    responsePayload?.engine ??
    message.Engine ??
    message.engine ??
    null;


  const engine =
    explicitEngine
      ? String(
          explicitEngine
        ).toUpperCase()
      : (
          role === "USER"
            ? null
            : (
                generatedQuery
                  ? "SQL"
                  : "CHAT"
              )
        );


  const answer =
    responsePayload?.answer ??
    responsePayload?.summary ??
    responsePayload?.executive_summary ??
    message.MessageText ??
    message.message_text ??
    "";


  const resolvedCustomer =
    normalizeCustomer(
      responsePayload?.resolved_customer ??
      responsePayload?.resolvedCustomer ??
      null
    );


  return {
    id:
      message.MessageId ??
      message.message_id ??
      crypto.randomUUID(),

    role:
      role === "USER"
        ? "user"
        : "ai",

    engine,

    text:
      answer,

    answer,

    content:
      answer,

    responseMode:
      responsePayload?.response_mode ??
      responsePayload?.responseMode ??
      "text",

    resolvedCustomer,

    customerContextSource:
      responsePayload?.customer_context_source ??
      null,

    executiveSummary:
      responsePayload?.executive_summary ??
      message.ExecutiveSummary ??
      message.executive_summary ??
      null,

    keyInsights:
      normalizeArrayValue(
        responsePayload?.key_insights ??
        message.KeyInsights ??
        message.key_insights
      ),

    visual:
      normalizeObjectValue(
        responsePayload?.visual ??
        message.Visual ??
        message.visual
      ),

    suggestions:
      normalizeArrayValue(
        responsePayload?.suggestions ??
        responsePayload?.suggested_questions ??
        message.Suggestions ??
        message.suggestions
      ),

    rows,

    generatedQuery,

    executedQuery:
      responsePayload?.executed_sql ??
      null,

    queryType:
      message.QueryType ??
      message.query_type ??
      engine ??
      null,

    source:
      responsePayload?.source ??
      message.DataSource ??
      message.data_source ??
      (
        engine === "CHAT"
          ? "GPT"
          : "Azure SQL"
      ),

    status:
      responsePayload?.status ??
      message.ExecutionStatus ??
      message.execution_status ??
      (
        role === "ASSISTANT"
          ? "success"
          : null
      ),

    executionTime:
      responsePayload
        ?.execution_time_ms ??
      message.ExecutionTimeMs ??
      message.execution_time_ms ??
      null,

    timings:
      responsePayload?.timings ??
      null,

    rowCount:
      responsePayload?.row_count ??
      message.RowCount ??
      message.row_count ??
      rows.length,

    requestPlan:
      responsePayload?.request_plan ??
      null,
  };
}


// =========================================================
// FIND LAST RESOLVED CUSTOMER
// =========================================================

function findLastResolvedCustomer(
  messages
) {

  if (
    !Array.isArray(
      messages
    )
  ) {

    return null;
  }


  for (
    let index =
      messages.length - 1;

    index >= 0;

    index -= 1
  ) {

    const customer =
      normalizeCustomer(
        messages[index]
          ?.resolvedCustomer
      );


    if (
      customer
    ) {

      return customer;
    }
  }


  return null;
}


// =========================================================
// SALES INSIGHT SECTION
// =========================================================

function formatVisitInsight(item) {
  if (item && typeof item === "object" && !Array.isArray(item)) {
    return Object.entries(item).map(([key, value]) =>
      key.replace(/_/g, " ") + ": " + (typeof value === "object" ? JSON.stringify(value) : String(value))
    ).join(" · ");
  }
  if (typeof item === "string" && item.trim().startsWith("{")) {
    try { return formatVisitInsight(JSON.parse(item)); } catch { /* legacy text */ }
    const pairs = [...item.matchAll(/'([a-zA-Z_]+)'\s*:\s*(?:'([^']*)'|(-?\d+(?:\.\d+)?|True|False|None))/g)];
    if (pairs.length && item.trim() === "{" + pairs.map(m => m[0]).join(", ") + "}") {
      return pairs.map(m => m[1].replace(/_/g, " ") + ": " + (m[2] ?? m[3])).join(" · ");
    }
  }
  return String(item ?? "");
}

function SalesInsightSection({
  title,
  items,
}) {

  if (
    !Array.isArray(
      items
    ) ||
    items.length === 0
  ) {

    return null;
  }


  return (

    <div
      className=
        "sales-insight-section"
    >

      <strong>
        {title}
      </strong>


      <ul>

        {items.map(
          (
            item,
            index
          ) => (

            <li
              key={
                `${title}-${index}-${item}`
              }
            >

              {formatVisitInsight(item)}

            </li>

          )
        )}

      </ul>

    </div>
  );
}


// =========================================================
// SALES APP
// =========================================================

function SalesApp() {
  const [contextView, setContextView] = useState("customer");
  const [recordingStatus, setRecordingStatus] = useState({active:false, seconds:0});

  // =====================================================
  // USER
  // =====================================================

  const [
    currentUser,
    setCurrentUser,
  ] = useState(null);


  const [
    userLoading,
    setUserLoading,
  ] = useState(true);


  const [
    userError,
    setUserError,
  ] = useState(null);


  // =====================================================
  // CHAT
  // =====================================================

  const [
    messages,
    setMessages,
  ] = useState([
    salesInitialMessage,
  ]);


  const [
    isLoading,
    setIsLoading,
  ] = useState(false);


  const [
    conversations,
    setConversations,
  ] = useState([]);


  const [
    activeConversationId,
    setActiveConversationId,
  ] = useState(null);


  // =====================================================
  // RESPONSE MODE
  // =====================================================

  const [
    responseMode,
    setResponseMode,
  ] = useState(
    "text"
  );


  // =====================================================
  // VOICE SUMMARY
  // =====================================================

  const [
    voiceAudioUrl,
    setVoiceAudioUrl,
  ] = useState(null);


  const [
    isGeneratingVoice,
    setIsGeneratingVoice,
  ] = useState(false);


  const [
    voiceGenerationError,
    setVoiceGenerationError,
  ] = useState(null);


  // =====================================================
  // SALES BRIEFING
  // =====================================================

  const [
    isGeneratingSalesBriefing,
    setIsGeneratingSalesBriefing,
  ] = useState(false);


  const [
    salesBriefingError,
    setSalesBriefingError,
  ] = useState(null);


  const [
    salesBriefing,
    setSalesBriefing,
  ] = useState(null);


  const [
    showSalesBriefingTranscript,
    setShowSalesBriefingTranscript,
  ] = useState(false);


  // =====================================================
  // CUSTOMER
  // =====================================================

  const [
    selectedCustomer,
    setSelectedCustomer,
  ] = useState(null);


  const [
    customerSnapshot,
    setCustomerSnapshot,
  ] = useState(null);


  const [
    isLoadingCustomerSnapshot,
    setIsLoadingCustomerSnapshot,
  ] = useState(false);


  const [
    customerSnapshotError,
    setCustomerSnapshotError,
  ] = useState(null);


  // =====================================================
  // VISIT
  // =====================================================

  const [
    activeVisit,
    setActiveVisit,
  ] = useState(null);

  useEffect(() => {
    if (activeVisit?.visit_id) setContextView("recording");
  }, [activeVisit?.visit_id]);


  const [
    isStartingVisit,
    setIsStartingVisit,
  ] = useState(false);


  const [
    startVisitError,
    setStartVisitError,
  ] = useState(null);


  const [
    isEndingVisit,
    setIsEndingVisit,
  ] = useState(false);


  const [
    endVisitError,
    setEndVisitError,
  ] = useState(null);


  const [
    completedVisit,
    setCompletedVisit,
  ] = useState(null);


  // =====================================================
  // VISIT INSIGHTS
  // =====================================================

  const [
    visitInsights,
    setVisitInsights,
  ] = useState(null);


  // =====================================================
  // RECORDING
  // =====================================================

  const [
    salesRecording,
    setSalesRecording,
  ] = useState(null);


  const [
    savedRecording,
    setSavedRecording,
  ] = useState(null);


  const [
    isSavingRecording,
    setIsSavingRecording,
  ] = useState(false);


  const [
    isTranscribing,
    setIsTranscribing,
  ] = useState(false);


  const [
    completedRecordingCount,
    setCompletedRecordingCount,
  ] = useState(0);


  const [
    recordingProcessingError,
    setRecordingProcessingError,
  ] = useState(null);


  // =====================================================
  // CLEAN UP BROWSER AUDIO URL
  //
  // Prevent memory leak when a new voice summary replaces
  // the previous one.
  // =====================================================

  useEffect(
    () => {

      return () => {

        if (
          voiceAudioUrl
        ) {

          URL.revokeObjectURL(
            voiceAudioUrl
          );
        }
      };

    },
    [
      voiceAudioUrl,
    ]
  );


  // =====================================================
  // CLEAR VOICE RESULT
  // =====================================================

  function clearVoiceSummary() {

    setVoiceAudioUrl(
      null
    );


    setVoiceGenerationError(
      null
    );


    setIsGeneratingVoice(
      false
    );
  }


  // =====================================================
  // LOAD AUTHENTICATED USER
  // =====================================================

  useEffect(
    () => {

      async function loadAuthenticatedUser() {

        try {

          setUserLoading(
            true
          );


          setUserError(
            null
          );


          const authenticatedUser =
            await getCurrentUser();


          if (
            !authenticatedUser?.id
          ) {

            throw new Error(
              "Authenticated Entra user could not be loaded."
            );
          }


          console.log(
            "Sales authenticated user:",
            authenticatedUser
          );


          setCurrentUser(
            authenticatedUser
          );


        } catch (
          error
        ) {

          console.error(
            "Unable to load Sales Agent user:",
            error
          );


          setUserError(
            error instanceof Error
              ? error.message
              : "Unable to load authenticated user."
          );


        } finally {

          setUserLoading(
            false
          );
        }
      }


      loadAuthenticatedUser();

    },
    []
  );


  // =====================================================
  // LOAD HISTORY AFTER AUTH
  // =====================================================

  useEffect(
    () => {

      if (
        !currentUser?.id
      ) {

        return;
      }


      loadConversationHistory(
        true
      );

    },
    [
      currentUser?.id,
    ]
  );


  // =====================================================
  // LOAD CUSTOMER SNAPSHOT
  // =====================================================

  async function loadCustomerSnapshot(
    customer
  ) {

    const normalizedCustomer =
      normalizeCustomer(
        customer
      );


    if (
      !normalizedCustomer?.bmd_code
    ) {

      setCustomerSnapshot(
        null
      );


      return;
    }


    try {

      setIsLoadingCustomerSnapshot(
        true
      );


      setCustomerSnapshotError(
        null
      );


      const snapshot =
        await getSalesCustomerSnapshot({
          bmdCode:
            normalizedCustomer.bmd_code,
        });


      setCustomerSnapshot(
        snapshot
      );


    } catch (
      error
    ) {

      console.error(
        "Unable to load customer snapshot:",
        error
      );


      setCustomerSnapshot(
        null
      );


      setCustomerSnapshotError(
        error instanceof Error
          ? error.message
          : "Unable to load customer business snapshot."
      );


    } finally {

      setIsLoadingCustomerSnapshot(
        false
      );
    }
  }


  // =====================================================
  // APPLY CUSTOMER RESOLVED BY CHAT
  // =====================================================

  async function applyResolvedCustomerFromChat(
    customer
  ) {

    const resolvedCustomer =
      normalizeCustomer(
        customer
      );


    if (
      !resolvedCustomer
    ) {

      return;
    }


    const existingBmdCode =
      String(
        selectedCustomer?.bmd_code ||
        ""
      ).trim();


    if (
      existingBmdCode ===
      resolvedCustomer.bmd_code
    ) {

      return;
    }


    setSelectedCustomer(
      resolvedCustomer
    );


    setActiveVisit(
      null
    );


    setCompletedVisit(
      null
    );


    setVisitInsights(
      null
    );


    setStartVisitError(
      null
    );


    setEndVisitError(
      null
    );


    setSalesRecording(
      null
    );


    setSavedRecording(
      null
    );


    setCompletedRecordingCount(
      0
    );


    setRecordingProcessingError(
      null
    );


    await loadCustomerSnapshot(
      resolvedCustomer
    );
  }


  // =====================================================
  // RESTORE CUSTOMER FROM HISTORY
  // =====================================================

  async function restoreCustomerFromMessages(
    formattedMessages
  ) {

    const customer =
      findLastResolvedCustomer(
        formattedMessages
      );


    if (
      !customer
    ) {

      setSelectedCustomer(
        null
      );


      setCustomerSnapshot(
        null
      );


      return;
    }


    setSelectedCustomer(
      customer
    );


    await loadCustomerSnapshot(
      customer
    );
  }


  // =====================================================
  // LOAD SALES CONVERSATION HISTORY
  // =====================================================

  async function loadConversationHistory(
    restoreActive = false
  ) {

    if (
      !currentUser?.id
    ) {

      return;
    }


    try {

      const history =
        await getConversations(currentUser.id, AGENT_ID, {limit: 10});


      const normalizedHistory =
        Array.isArray(
          history
        )
          ? history
          : [];


      setConversations(
        normalizedHistory
      );


      if (
        !restoreActive
      ) {

        return;
      }


      const storedConversationId =
        sessionStorage.getItem(
          ACTIVE_CONVERSATION_KEY
        );


      if (
        !storedConversationId
      ) {

        return;
      }


      const restoreHistory = normalizedHistory.some(c => c.id === storedConversationId) ? normalizedHistory : await getConversations(currentUser.id, AGENT_ID);
      const conversationExists = restoreHistory.some(
          (
            conversation
          ) =>
            conversation.id ===
            storedConversationId
        );


      if (
        !conversationExists
      ) {

        sessionStorage.removeItem(
          ACTIVE_CONVERSATION_KEY
        );


        return;
      }


      const historyMessages =
        await getConversationMessages(
          storedConversationId
        );


      const formattedMessages =
        Array.isArray(
          historyMessages
        )
          ? historyMessages.map(
              normalizeHistoryMessage
            )
          : [];


      setActiveConversationId(
        storedConversationId
      );


      setMessages(
        formattedMessages.length > 0
          ? formattedMessages
          : [
              salesInitialMessage,
            ]
      );


      await restoreCustomerFromMessages(
        formattedMessages
      );


    } catch (
      error
    ) {

      console.error(
        "Unable to load Sales conversations:",
        error
      );
    }
  }


  // =====================================================
  // ENSURE CHAT CONVERSATION
  // =====================================================

  async function ensureConversation(
    question
  ) {

    if (
      activeConversationId
    ) {

      sessionStorage.setItem(
        ACTIVE_CONVERSATION_KEY,
        activeConversationId
      );


      return activeConversationId;
    }


    if (
      !currentUser?.id
    ) {

      throw new Error(
        "Authenticated user is not available."
      );
    }


    const title =
      createConversationTitle(
        question,
        selectedCustomer
      );


    const newConversation =
      await createConversation(
        currentUser,
        title,
        AGENT_ID
      );


    if (
      !newConversation?.id
    ) {

      throw new Error(
        "Backend did not return a conversation ID."
      );
    }


    setActiveConversationId(
      newConversation.id
    );


    sessionStorage.setItem(
      ACTIVE_CONVERSATION_KEY,
      newConversation.id
    );


    setConversations(
      (
        previous
      ) => [

        newConversation,

        ...previous.filter(
          (
            conversation
          ) =>
            conversation.id !==
            newConversation.id
        ),

      ]
    );


    return newConversation.id;
  }


  // =====================================================
  // ENSURE VISIT CONVERSATION
  // =====================================================

  async function getOrCreateSalesConversation() {

    if (
      activeConversationId
    ) {

      return activeConversationId;
    }


    if (
      !currentUser?.id
    ) {

      throw new Error(
        "Authenticated user is not available."
      );
    }


    if (
      !selectedCustomer?.bmd_name
    ) {

      throw new Error(
        "Selected customer is not available."
      );
    }


    const conversationTitle =
      `Visit - ${selectedCustomer.bmd_name}`;


    const newConversation =
      await createConversation(
        currentUser,
        conversationTitle,
        AGENT_ID
      );


    if (
      !newConversation?.id
    ) {

      throw new Error(
        "Unable to create Sales conversation."
      );
    }


    setActiveConversationId(
      newConversation.id
    );


    sessionStorage.setItem(
      ACTIVE_CONVERSATION_KEY,
      newConversation.id
    );


    setConversations(
      (
        previous
      ) => [

        newConversation,

        ...previous.filter(
          (
            conversation
          ) =>
            conversation.id !==
            newConversation.id
        ),

      ]
    );


    return newConversation.id;
  }


  // =====================================================
  // RESET VISIT STATE
  // =====================================================

  function resetVisitState() {

    setActiveVisit(
      null
    );


    setCompletedVisit(
      null
    );


    setVisitInsights(
      null
    );


    setStartVisitError(
      null
    );


    setEndVisitError(
      null
    );


    setIsStartingVisit(
      false
    );


    setIsEndingVisit(
      false
    );


    setSalesRecording(
      null
    );


    setSavedRecording(
      null
    );


    setCompletedRecordingCount(
      0
    );


    setRecordingProcessingError(
      null
    );
  }


  // =====================================================
  // CUSTOMER SELECTION
  // =====================================================

  async function handleCustomerSelect(
    customer
  ) {

    const normalizedCustomer =
      normalizeCustomer(
        customer
      );


    const previousCode =
      String(
        selectedCustomer?.bmd_code ||
        ""
      ).trim();


    const nextCode =
      String(
        normalizedCustomer?.bmd_code ||
        ""
      ).trim();


    const customerChanged =
      Boolean(
        nextCode
      ) &&
      previousCode !==
        nextCode;


    if (
      customerChanged
    ) {

      sessionStorage.removeItem(
        ACTIVE_CONVERSATION_KEY
      );


      setActiveConversationId(
        null
      );


      setMessages([
        salesInitialMessage,
      ]);


      clearVoiceSummary();


      setSalesBriefingError(
        null
      );


      setSalesBriefing(
        null
      );


      setShowSalesBriefingTranscript(
        false
      );
    }


    setSelectedCustomer(
      normalizedCustomer
    );


    setCustomerSnapshot(
      null
    );


    setCustomerSnapshotError(
      null
    );


    resetVisitState();


    if (
      !normalizedCustomer?.bmd_code
    ) {

      return;
    }


    await loadCustomerSnapshot(
      normalizedCustomer
    );
  }


  // =====================================================
  // START VISIT
  // =====================================================

  async function handleStartVisit() {

    if (
      !selectedCustomer?.bmd_code
    ) {

      setStartVisitError(
        "Please select a primary customer first."
      );


      return;
    }


    const visitUserId = currentUser?.id;


    if (
      !visitUserId
    ) {

      setStartVisitError(
        "Authenticated user could not be identified."
      );


      return;
    }


    if (
      activeVisit?.visit_id
    ) {

      return;
    }


    try {

      setIsStartingVisit(
        true
      );


      setStartVisitError(
        null
      );


      setEndVisitError(
        null
      );


      const visit =
        await startSalesVisit({
          bmdCode:
            selectedCustomer.bmd_code,

          userId:
            visitUserId,

          conversationId:
            null,
        });


      if (
        !visit?.visit_id
      ) {

        throw new Error(
          "Visit was started but visit ID was not returned."
        );
      }


      setActiveVisit(
        visit
      );


    } catch (
      error
    ) {

      console.error(
        "Unable to start Sales visit:",
        error
      );


      setStartVisitError(
        error instanceof Error
          ? error.message
          : "Unable to start customer visit."
      );


    } finally {

      setIsStartingVisit(
        false
      );
    }
  }


  // =====================================================
  // COMPLETE VISIT
  // =====================================================

  async function handleEndVisit() {

    if (
      !activeVisit?.visit_id
    ) {

      setEndVisitError(
        "There is no active Sales visit to complete."
      );


      return;
    }


    if (
      !selectedCustomer?.bmd_code
    ) {

      setEndVisitError(
        "Selected customer is not available."
      );


      return;
    }


    if (
      completedRecordingCount <= 0
    ) {

      setEndVisitError(
        "Save at least one customer conversation before finishing the visit."
      );


      return;
    }


    const visitUserId = currentUser?.id;


    try {

      setIsEndingVisit(
        true
      );


      setEndVisitError(
        null
      );


      const result =
        await completeSalesVisit({
          visitId:
            activeVisit.visit_id,

          bmdCode:
            selectedCustomer.bmd_code,

          userId:
            visitUserId,
        });


      if (
        !result?.insights
      ) {

        throw new Error(
          "Visit was completed but no Sales insights were returned."
        );
      }


      setVisitInsights(
        result.insights
      );


      setCompletedVisit(
        result.visit ||
        activeVisit
      );


      setActiveVisit(
        null
      );


      setSalesRecording(
        null
      );


      setSavedRecording(
        null
      );


      setCompletedRecordingCount(
        0
      );


    } catch (
      error
    ) {

      console.error(
        "Unable to finish Sales visit:",
        error
      );


      setEndVisitError(
        error instanceof Error
          ? error.message
          : "Unable to finish the visit and generate insights."
      );


    } finally {

      setIsEndingVisit(
        false
      );
    }
  }


  // =====================================================
  // RESPONSE MODE
  // =====================================================

  function handleResponseModeSelect(
    mode
  ) {

    const cleanMode =
      String(
        mode || ""
      )
        .trim()
        .toLowerCase();


    if (
      ![
        "text",
        "voice",
        "podcast",
      ].includes(
        cleanMode
      )
    ) {

      return;
    }


    setResponseMode(
      cleanMode
    );


    // If user moves away from Voice, remove old audio.

    if (
      cleanMode !==
      "voice"
    ) {

      clearVoiceSummary();
    }
  }


  // =====================================================
  // SALES BRIEFING
  // =====================================================

  async function handleSalesBriefingClick() {

    if (
      !selectedCustomer?.bmd_code ||
      isSalesBusy ||
      isGeneratingSalesBriefing
    ) {

      return;
    }


    const loadingId =
      crypto.randomUUID();


    try {

      setIsGeneratingSalesBriefing(
        true
      );


      setSalesBriefingError(
        null
      );


      setVoiceGenerationError(
        null
      );


      clearVoiceSummary();


      setResponseMode(
        "podcast"
      );


      // ===============================================
      // SHOW PREPARING MESSAGE IN CHAT
      // ===============================================

      setMessages(
        (
          previous
        ) => [

          ...previous,

          {
            id:
              loadingId,

            role:
              "ai",

            engine:
              "SALES_BRIEFING",

            text:
              selectedCustomer?.bmd_name
                ? (
                    `Preparing a personalized Sales Briefing for ${selectedCustomer.bmd_name}...`
                  )
                : (
                    "Preparing your personalized Sales Briefing..."
                  ),

            status:
              "loading",

            responseMode:
              "podcast",

            rows:
              [],

            rowCount:
              0,

            keyInsights:
              [],

            suggestions:
              [],

            resolvedCustomer:
              selectedCustomer,

            isLoading:
              true,
          },

        ]
      );


      // ===============================================
      // GENERATE GROUNDED SALES BRIEFING
      //
      // IMPORTANT:
      // customerSnapshot is the exact snapshot already
      // displayed in the right-side Customer Context panel.
      // ===============================================

      const briefing =
        await generateSalesBriefing({
          bmdCode:
            selectedCustomer.bmd_code,

          businessSnapshot:
            customerSnapshot,
        });


      const script =
        String(
          briefing?.script ||
          briefing?.voice_summary_text ||
          ""
        ).trim();


      if (
        !script
      ) {

        throw new Error(
          "The Sales Briefing did not return a script."
        );
      }


      // ===============================================
      // STORE INTELLIGENCE FOR THE COMPACT BRIEFING CARD
      //
      // The full transcript is intentionally NOT dumped
      // into the chat anymore.
      // ===============================================

      setSalesBriefing(
        {
          ...briefing,
          script,
        }
      );


      setShowSalesBriefingTranscript(
        false
      );


      setMessages(
        (
          previous
        ) =>
          previous.map(
            (
              message
            ) =>
              message.id ===
                loadingId
                ? {
                    ...message,

                    engine:
                      "SALES_BRIEFING",

                    text:
                      briefing?.headline ||
                      "Your Sales Briefing is ready. Use the audio player and today's focus below.",

                    answer:
                      briefing?.headline ||
                      "Your Sales Briefing is ready.",

                    content:
                      briefing?.headline ||
                      "Your Sales Briefing is ready.",

                    responseMode:
                      "podcast",

                    status:
                      "success",

                    source:
                      briefing?.source ||
                      "Sales Briefing Intelligence",

                    resolvedCustomer:
                      selectedCustomer,

                    isLoading:
                      false,
                  }
                : message
          )
      );


      // ===============================================
      // REUSE EXISTING SALES VOICE SERVICE
      // ===============================================

      try {

        setIsGeneratingVoice(
          true
        );


        setVoiceGenerationError(
          null
        );


        const audioBlob =
          await synthesizeSalesVoiceSummary({
            text:
              script,
          });


        const audioUrl =
          URL.createObjectURL(
            audioBlob
          );


        setVoiceAudioUrl(
          audioUrl
        );


      } catch (
        voiceError
      ) {

        console.error(
          "Unable to synthesize Sales Briefing audio:",
          voiceError
        );


        setVoiceGenerationError(
          voiceError instanceof Error
            ? voiceError.message
            : "Sales Briefing text was generated, but audio could not be created."
        );


      } finally {

        setIsGeneratingVoice(
          false
        );
      }


    } catch (
      error
    ) {

      console.error(
        "Unable to generate Sales Briefing:",
        error
      );


      const message =
        error instanceof Error
          ? error.message
          : "Unable to generate Sales Briefing.";


      setSalesBriefingError(
        message
      );


      setMessages(
        (
          previous
        ) =>
          previous.map(
            (
              item
            ) =>
              item.id ===
                loadingId
                ? {
                    ...item,

                    engine:
                      "SALES_BRIEFING",

                    text:
                      message,

                    status:
                      "error",

                    source:
                      "Sales Briefing",

                    responseMode:
                      "podcast",

                    isLoading:
                      false,
                  }
                : item
          )
      );


    } finally {

      setIsGeneratingSalesBriefing(
        false
      );
    }
  }


  // =====================================================
  // QUESTION SUBMIT
  // =====================================================

  async function handleQuestionSubmit(
    question
  ) {

    const cleanQuestion =
      String(
        question || ""
      ).trim();


    if (
      !cleanQuestion ||
      isLoading
    ) {

      return;
    }


    await handleSend(
      cleanQuestion
    );
  }


  // =====================================================
  // SEND CUSTOMER-AWARE SALES CHAT
  // =====================================================

  async function handleSend(
    question
  ) {

    const cleanQuestion =
      String(
        question || ""
      ).trim();


    if (
      !cleanQuestion ||
      isLoading
    ) {

      return;
    }


    if (
      !currentUser?.id
    ) {

      alert(
        "Unable to identify the authenticated user."
      );


      return;
    }


    setIsLoading(
      true
    );


    // Remove previous audio whenever a new question starts.

    clearVoiceSummary();


    const userMessage = {
      id:
        crypto.randomUUID(),

      role:
        "user",

      text:
        cleanQuestion,
    };


    const loadingId =
      crypto.randomUUID();


    setMessages(
      (
        previous
      ) => [

        ...previous,

        userMessage,

        {
          id:
            loadingId,

          role:
            "ai",

          engine:
            "PLANNER",

          text:
            selectedCustomer?.bmd_name
              ? `Analyzing ${selectedCustomer.bmd_name}...`
              : "Understanding your Sales question...",

          progressStage:
            "starting",

          visual:
            null,

          rows:
            [],

          rowCount:
            0,

          _streamSummary:
            "",

          _streamInsights:
            [],

          isLoading:
            true,
        },

      ]
    );


    try {

      const conversationId =
        await ensureConversation(
          cleanQuestion
        );


      const response =
        await sendSalesMessageStream({
          question:
            cleanQuestion,

          conversationId,

          userId:
            currentUser.id,

          selectedCustomer,

          responseMode,

          onProgress:
            (
              progress
            ) => {

              const eventType =
                String(
                  progress?.type ||
                  ""
                )
                  .trim()
                  .toLowerCase();


              // ===============================================
              // SUMMARY + KEY INSIGHT TOKENS
              // ===============================================

              if (
                eventType ===
                "token"
              ) {

                const section =
                  String(
                    progress?.section ||
                    ""
                  )
                    .trim()
                    .toLowerCase();


                const delta =
                  String(
                    progress?.delta ||
                    ""
                  );


                if (
                  !delta
                ) {

                  return;
                }


                setMessages(
                  (
                    previous
                  ) =>
                    previous.map(
                      (
                        message
                      ) => {

                        if (
                          message.id !==
                          loadingId
                        ) {

                          return message;
                        }


                        const currentSummary =
                          String(
                            message._streamSummary ||
                            ""
                          );


                        const currentInsights =
                          Array.isArray(
                            message._streamInsights
                          )
                            ? [
                                ...message._streamInsights
                              ]
                            : [];


                        if (
                          section ===
                          "executive_summary"
                        ) {

                          const nextSummary =
                            currentSummary +
                            delta;


                          return {
                            ...message,

                            engine:
                              "SQL",

                            _streamSummary:
                              nextSummary,

                            _streamInsights:
                              currentInsights,

                            text:
                              `Executive Summary\n${nextSummary}`,

                            progressStage:
                              "executive_summary",

                            isLoading:
                              true,
                          };
                        }


                        if (
                          section ===
                          "key_insight"
                        ) {

                          const insightIndex =
                            Number.isInteger(
                              progress?.index
                            )
                              ? progress.index
                              : Number(
                                  progress?.index ||
                                  0
                                );


                          while (
                            currentInsights.length <=
                            insightIndex
                          ) {

                            currentInsights.push(
                              ""
                            );
                          }


                          currentInsights[
                            insightIndex
                          ] =
                            String(
                              currentInsights[
                                insightIndex
                              ] ||
                              ""
                            )
                            + delta;


                          const insightText =
                            currentInsights
                              .filter(
                                (
                                  item
                                ) =>
                                  String(
                                    item ||
                                    ""
                                  ).trim()
                              )
                              .map(
                                (
                                  item
                                ) =>
                                  `• ${item}`
                              )
                              .join(
                                "\n"
                              );


                          return {
                            ...message,

                            engine:
                              "SQL",

                            _streamSummary:
                              currentSummary,

                            _streamInsights:
                              currentInsights,

                            text:
                              (
                                `Executive Summary\n${currentSummary}`
                                + "\n\n"
                                + "Key Insights\n"
                                + insightText
                              ),

                            progressStage:
                              "key_insights",

                            isLoading:
                              true,
                          };
                        }


                        return message;
                      }
                    )
                );


                return;
              }


              // ===============================================
              // SECTION COMPLETE
              // ===============================================

              if (
                eventType ===
                "section_complete"
              ) {

                const section =
                  String(
                    progress?.section ||
                    ""
                  )
                    .trim()
                    .toLowerCase();


                setMessages(
                  (
                    previous
                  ) =>
                    previous.map(
                      (
                        message
                      ) =>
                        message.id ===
                          loadingId
                          ? {
                              ...message,

                              progressStage:
                                section,
                            }
                          : message
                    )
                );


                return;
              }


              // ===============================================
              // CHART
              // ===============================================

              if (
                eventType ===
                "visual"
              ) {

                setMessages(
                  (
                    previous
                  ) =>
                    previous.map(
                      (
                        message
                      ) =>
                        message.id ===
                          loadingId
                          ? {
                              ...message,

                              visual:
                                (
                                  progress?.visual &&
                                  typeof progress.visual ===
                                    "object"
                                )
                                  ? progress.visual
                                  : null,

                              progressStage:
                                "visual",

                              isLoading:
                                false,
                            }
                          : message
                    )
                );


                return;
              }


              // ===============================================
              // RESULT TABLE
              // ===============================================

              if (
                eventType ===
                "data"
              ) {

                const streamRows =
                  Array.isArray(
                    progress?.rows
                  )
                    ? progress.rows
                    : [];


                setMessages(
                  (
                    previous
                  ) =>
                    previous.map(
                      (
                        message
                      ) =>
                        message.id ===
                          loadingId
                          ? {
                              ...message,

                              rows:
                                streamRows,

                              rowCount:
                                progress?.row_count ??
                                streamRows.length,

                              progressStage:
                                "data",

                              isLoading:
                                false,
                            }
                          : message
                    )
                );


                return;
              }


              // ===============================================
              // NORMAL PROGRESS
              // ===============================================

              const progressMessage =
                String(
                  progress?.message ||
                  "Preparing the Sales response..."
                );


              setMessages(
                (
                  previous
                ) =>
                  previous.map(
                    (
                      message
                    ) =>
                      message.id ===
                        loadingId
                        ? (
                            message._streamSummary
                              ? message
                              : {
                                  ...message,

                                  text:
                                    progressMessage,

                                  progressStage:
                                    progress?.stage ||
                                    message.progressStage ||
                                    null,

                                  isLoading:
                                    true,
                                }
                          )
                        : message
                  )
              );
            },

        });


      // =================================================
      // BACKEND-RESOLVED CUSTOMER
      // =================================================

      const resolvedCustomer =
        normalizeCustomer(
          response?.resolved_customer
        );


      if (
        resolvedCustomer
      ) {

        await applyResolvedCustomerFromChat(
          resolvedCustomer
        );
      }


      // =================================================
      // NORMALIZE RESPONSE
      // =================================================

      const rows =
        Array.isArray(
          response?.rows
        )
          ? response.rows
          : (
              Array.isArray(
                response?.table
              )
                ? response.table
                : []
            );


      const responseEngine =
        String(
          response?.engine ||
          (
            rows.length > 0 ||
            response?.generated_sql ||
            response?.executed_sql
              ? "SQL"
              : "CHAT"
          )
        ).toUpperCase();


      const answer =
        (
          responseEngine ===
          "SQL"
            ? (
                response?.executive_summary ||
                response?.answer ||
                response?.summary
              )
            : (
                response?.answer ||
                response?.summary ||
                response?.executive_summary
              )
        )
        ||
        (
          responseEngine ===
            "CHAT"
            ? "No response was generated."
            : "The query completed successfully."
        );


      const effectiveResponseMode =
        String(
          response?.response_mode ||
          responseMode ||
          "text"
        )
          .trim()
          .toLowerCase();


      const assistantMessage = {
        id:
          crypto.randomUUID(),

        role:
          "ai",

        isLoading:
          false,

        progressStage:
          null,

        engine:
          responseEngine,

        text:
          answer,

        answer,

        content:
          answer,

        responseMode:
          effectiveResponseMode,

        resolvedCustomer,

        customerContextSource:
          response?.customer_context_source ||
          null,

        executiveSummary:
          response?.executive_summary ||
          null,

        keyInsights:
          Array.isArray(
            response?.key_insights
          )
            ? response.key_insights
            : [],

        visual:
          (
            response?.visual &&
            typeof response.visual ===
              "object"
          )
            ? response.visual
            : null,

        suggestions:
          Array.isArray(
            response?.suggestions
          )
            ? response.suggestions
            : (
                Array.isArray(
                  response?.suggested_questions
                )
                  ? response.suggested_questions
                  : []
              ),

        rows,

        generatedQuery:
          response?.generated_sql ||
          response?.executed_sql ||
          null,

        executedQuery:
          response?.executed_sql ||
          null,

        queryType:
          responseEngine,

        source:
          response?.source ||
          (
            responseEngine ===
              "CHAT"
              ? "Sales Agent"
              : "Azure SQL"
          ),

        rowCount:
          response?.row_count ??
          rows.length,

        executionTime:
          response?.execution_time_ms ??
          response?.timings
            ?.request_total_ms ??
          null,

        timings:
          response?.timings ||
          null,

        status:
          response?.status ||
          "success",

        errorMessage:
          response?.message ||
          null,

        requestPlan:
          response?.request_plan ||
          null,
      };


      setMessages(
        (
          previous
        ) =>
          previous.map(
            (
              message
            ) =>
              message.id ===
                loadingId
                ? assistantMessage
                : message
          )
      );


      // =================================================
      // VOICE SUMMARY
      //
      // Only final grounded answer is synthesized.
      //
      // No second SQL query.
      // No second LLM call.
      // =================================================

      if (
        effectiveResponseMode ===
          "voice" &&
        answer
      ) {

        try {

          setIsGeneratingVoice(
            true
          );


          setVoiceGenerationError(
            null
          );

          const voiceText =
            String(
             response?.voice_summary_text ||
            answer ||
            ""
             ).trim();
             
          const audioBlob =
            await synthesizeSalesVoiceSummary({
              text:
                answer,
            });


          const audioUrl =
            URL.createObjectURL(
              audioBlob
            );


          setVoiceAudioUrl(
            audioUrl
          );


        } catch (
          voiceError
        ) {

          console.error(
            "Unable to generate Sales voice summary:",
            voiceError
          );


          setVoiceGenerationError(
            voiceError instanceof Error
              ? voiceError.message
              : "Unable to generate voice summary."
          );


        } finally {

          setIsGeneratingVoice(
            false
          );
        }
      }


      await loadConversationHistory(
        false
      );


    } catch (
      error
    ) {

      console.error(
        "Unable to process Sales Agent request:",
        error
      );


      setMessages(
        (
          previous
        ) =>
          previous.map(
            (
              message
            ) =>
              message.id ===
                loadingId
                ? {
                    id:
                      crypto.randomUUID(),

                    role:
                      "ai",

                    isLoading:
                      false,

                    progressStage:
                      null,

                    engine:
                      "SYSTEM",

                    text:
                      error instanceof Error
                        ? error.message
                        : "Unable to process request.",

                    status:
                      "error",

                    source:
                      "System",

                    responseMode:
                      "text",

                    rows:
                      [],

                    keyInsights:
                      [],

                    suggestions:
                      [],

                    visual:
                      null,

                    resolvedCustomer:
                      null,
                  }
                : message
          )
      );


    } finally {

      setIsLoading(
        false
      );
    }
  }


  // =====================================================
  // RECORDING READY
  // =====================================================

  function handleRecordingReady(
    audioBlob
  ) {

    if (
      audioBlob &&
      !activeVisit?.visit_id
    ) {

      setSalesRecording(
        null
      );


      setRecordingProcessingError(
        "Start the customer visit before recording."
      );


      return;
    }


    if (
      audioBlob
    ) {

      setSavedRecording(
        null
      );


      setRecordingProcessingError(
        null
      );
    }


    setSalesRecording(
      audioBlob
    );


    if (
      !audioBlob
    ) {

      setSavedRecording(
        null
      );


      setRecordingProcessingError(
        null
      );
    }
  }


  // =====================================================
  // SAVE + TRANSCRIBE RECORDING
  // =====================================================

  async function handleSaveRecording() {

    if (
      !selectedCustomer?.bmd_code
    ) {

      alert(
        "Please select a primary customer first."
      );


      return;
    }


    if (
      !activeVisit?.visit_id
    ) {

      alert(
        "Please start the customer visit first."
      );


      return;
    }


    if (
      !salesRecording
    ) {

      alert(
        "Please record a customer conversation first."
      );


      return;
    }


    if (
      isSavingRecording ||
      isTranscribing ||
      isEndingVisit
    ) {

      return;
    }


    const currentVisitId =
      activeVisit.visit_id;


    setRecordingProcessingError(
      null
    );


    try {

      const conversationId =
        await getOrCreateSalesConversation();


      setIsSavingRecording(
        true
      );


      const saved =
        await uploadSalesRecording({
          audioBlob:
            salesRecording,

          conversationId,

          visitId:
            currentVisitId,

          bmdCode:
            selectedCustomer.bmd_code,
        });


      if (
        !saved?.blob_name ||
        !saved?.artifact_id
      ) {

        throw new Error(
          "Recording storage did not return the required identifiers."
        );
      }


      setSavedRecording(
        saved
      );


      setActiveVisit(
        (
          previous
        ) => {

          if (
            !previous
          ) {

            return previous;
          }


          return {
            ...previous,

            conversation_id:
              conversationId,
          };
        }
      );


      setIsSavingRecording(
        false
      );


      setIsTranscribing(
        true
      );


      const transcribed =
        await transcribeSalesRecording({
          blobName:
            saved.blob_name,

          artifactId:
            saved.artifact_id,

          visitId:
            currentVisitId,
        });


      const transcript =
        String(
          transcribed?.transcript ||
          ""
        ).trim();


      if (
        !transcript
      ) {

        throw new Error(
          "Speech processing completed but no transcript was generated."
        );
      }


      setCompletedRecordingCount(
        (
          previous
        ) =>
          previous + 1
      );


      setSalesRecording(
        null
      );


    } catch (
      error
    ) {

      console.error(
        "Sales recording processing failed:",
        error
      );


      setRecordingProcessingError(
        error instanceof Error
          ? error.message
          : "Unable to process Sales recording."
      );


    } finally {

      setIsSavingRecording(
        false
      );


      setIsTranscribing(
        false
      );
    }
  }


  // =====================================================
  // NEW CHAT
  // =====================================================

  function handleNewChat() {

    if (
      isLoading ||
      isStartingVisit ||
      isSavingRecording ||
      isTranscribing ||
      isEndingVisit ||
      isGeneratingVoice ||
      isGeneratingSalesBriefing
    ) {

      return;
    }


    sessionStorage.removeItem(
      ACTIVE_CONVERSATION_KEY
    );


    setActiveConversationId(
      null
    );


    setMessages([
      salesInitialMessage,
    ]);


    setResponseMode(
      "text"
    );


    clearVoiceSummary();


    setSalesBriefingError(
      null
    );


    setSalesBriefing(
      null
    );


    setShowSalesBriefingTranscript(
      false
    );


    setSelectedCustomer(
      null
    );


    setCustomerSnapshot(
      null
    );


    setCustomerSnapshotError(
      null
    );


    resetVisitState();
  }


  // =====================================================
  // OPEN HISTORY
  // =====================================================

  async function handleHistoryClick(
    conversationId
  ) {

    if (
      isLoading ||
      isStartingVisit ||
      isSavingRecording ||
      isTranscribing ||
      isEndingVisit ||
      isGeneratingVoice ||
      isGeneratingSalesBriefing ||
      !conversationId
    ) {

      return;
    }


    clearVoiceSummary();


    setSalesBriefingError(
      null
    );


    setSalesBriefing(
      null
    );


    setShowSalesBriefingTranscript(
      false
    );


    setIsLoading(
      true
    );


    try {

      const history =
        await getConversationMessages(
          conversationId
        );


      const formattedMessages =
        Array.isArray(
          history
        )
          ? history.map(
              normalizeHistoryMessage
            )
          : [];


      setActiveConversationId(
        conversationId
      );


      sessionStorage.setItem(
        ACTIVE_CONVERSATION_KEY,
        conversationId
      );


      setMessages(
        formattedMessages.length > 0
          ? formattedMessages
          : [
              salesInitialMessage,
            ]
      );


      resetVisitState();


      await restoreCustomerFromMessages(
        formattedMessages
      );


    } catch (
      error
    ) {

      console.error(
        "Unable to load Sales conversation:",
        error
      );


      alert(
        error instanceof Error
          ? error.message
          : "Unable to load conversation history."
      );


    } finally {

      setIsLoading(
        false
      );
    }
  }


  // =====================================================
  // GLOBAL BUSY STATE
  // =====================================================

  const isSalesBusy =
    isLoading ||
    isLoadingCustomerSnapshot ||
    isStartingVisit ||
    isSavingRecording ||
    isTranscribing ||
    isEndingVisit ||
    isGeneratingVoice ||
    isGeneratingSalesBriefing;


  // =====================================================
  // USER LOADING
  // =====================================================

  if (
    userLoading
  ) {

    return (

      <div
        className=
          "sales-page-status"
      >

        Loading your Sales Intelligence Agent...

      </div>
    );
  }


  // =====================================================
  // USER ERROR
  // =====================================================

  if (
    userError ||
    !currentUser
  ) {

    return (

      <div
        className=
          "sales-page-status"
      >

        <strong>
          Unable to load your user profile.
        </strong>


        <span>
          {userError}
        </span>

      </div>
    );
  }


  // =====================================================
  // UI
  //
  // Three-panel Sales workspace:
  //
  // LEFT   : collapsible conversation sidebar
  // CENTER : chat + voice + response controls
  // RIGHT  : collapsible customer / snapshot / visit panel
  //
  // Sales business logic is unchanged.
  // =====================================================

  return (

    <Layout
      onLoadOlder={async () => { try { const all = await getConversations(currentUser.id, AGENT_ID); setConversations(all); } catch (error) { console.error('Unable to load older chats', error); } }}
user={
        currentUser
      }

      chatHistory={
        conversations
      }

      activeConversationId={
        activeConversationId
      }

      onHistoryClick={
        handleHistoryClick
      }

      onNewChat={
        handleNewChat
      }

      headerSubtitle=
        "Sales Intelligence Agent"

      sidebarCollapsible
    >

      <div
        className=
          "sales-agent-workspace"
      >

        {/* ===============================================
            CENTER PANEL
            =============================================== */}

        <section
          className=
            "sales-center-panel"
        >

          {recordingStatus.active && <div role="status" style={{display:"flex",alignItems:"center",gap:10,padding:"10px 16px",borderBottom:"1px solid #e6e6e6",color:"#C62828",fontWeight:600}}>
            <span aria-hidden="true">●</span> Recording customer conversation
            <span style={{marginLeft:"auto",fontVariantNumeric:"tabular-nums"}}>{Math.floor(recordingStatus.seconds/60).toString().padStart(2,"0")}:{(recordingStatus.seconds%60).toString().padStart(2,"0")}</span>
          </div>}
          {/* CHAT RESULTS */}

          <ChatWindow
            messages={
              messages
            }

            onSuggestionClick={
              handleQuestionSubmit
            }
          />


          {/* CHAT CONTROLS */}

          <div
            className=
              "sales-center-controls"
          >

            {/* SALES BRIEFING INTELLIGENCE CARD */}

            {
              responseMode === "podcast" &&
              salesBriefing && (

                <div
                  style={{
                    marginBottom:
                      "12px",
                    padding:
                      "16px",
                    border:
                      "1px solid #d7e2ee",
                    borderRadius:
                      "14px",
                    background:
                      "#ffffff",
                    boxShadow:
                      "0 2px 8px rgba(0,0,0,0.04)",
                  }}
                >

                  <div
                    style={{
                      display:
                        "flex",
                      justifyContent:
                        "space-between",
                      gap:
                        "16px",
                      alignItems:
                        "flex-start",
                      marginBottom:
                        "12px",
                    }}
                  >

                    <div>

                      <div
                        style={{
                          fontSize:
                            "13px",
                          fontWeight:
                            700,
                          marginBottom:
                            "4px",
                        }}
                      >
                        🎧 Sales Briefing
                      </div>


                      <div
                        style={{
                          fontSize:
                            "12px",
                          fontWeight:
                            600,
                        }}
                      >
                        {
                          salesBriefing?.customer_name ||
                          selectedCustomer?.bmd_name ||
                          "Selected customer"
                        }
                      </div>


                      {
                        salesBriefing?.headline && (

                          <div
                            style={{
                              marginTop:
                                "6px",
                              fontSize:
                                "12px",
                              color:
                                "#44546a",
                              lineHeight:
                                1.45,
                            }}
                          >
                            {
                              salesBriefing.headline
                            }
                          </div>

                        )
                      }

                    </div>


                    {
                      salesBriefing?.performance_status && (

                        <span
                          style={{
                            padding:
                              "5px 9px",
                            borderRadius:
                              "999px",
                            background:
                              "#eef4fb",
                            fontSize:
                              "10px",
                            fontWeight:
                              700,
                            whiteSpace:
                              "nowrap",
                          }}
                        >
                          {
                            String(
                              salesBriefing.performance_status
                            )
                              .replaceAll(
                                "_",
                                " "
                              )
                          }
                        </span>

                      )
                    }

                  </div>


                  {
                    Array.isArray(
                      salesBriefing?.key_metrics
                    ) &&
                    salesBriefing.key_metrics.length >
                      0 && (

                      <div
                        style={{
                          display:
                            "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(110px, 1fr))",
                          gap:
                            "8px",
                          marginBottom:
                            "14px",
                        }}
                      >

                        {
                          salesBriefing.key_metrics
                            .slice(
                              0,
                              5
                            )
                            .map(
                              (
                                metric,
                                index
                              ) => (

                                <div
                                  key={
                                    `${metric?.label || "metric"}-${index}`
                                  }
                                  style={{
                                    padding:
                                      "9px 10px",
                                    border:
                                      "1px solid #edf1f5",
                                    borderRadius:
                                      "10px",
                                    background:
                                      "#f8fafc",
                                  }}
                                >

                                  <div
                                    style={{
                                      fontSize:
                                        "9px",
                                      color:
                                        "#667085",
                                    }}
                                  >
                                    {
                                      metric?.label
                                    }
                                  </div>


                                  <div
                                    style={{
                                      marginTop:
                                        "2px",
                                      fontSize:
                                        "13px",
                                      fontWeight:
                                        700,
                                    }}
                                  >
                                    {
                                      metric?.value
                                    }
                                    {
                                      metric?.unit
                                        ? ` ${metric.unit}`
                                        : ""
                                    }
                                  </div>

                                </div>

                              )
                            )
                        }

                      </div>

                    )
                  }


                  {
                    Array.isArray(
                      salesBriefing?.today_focus
                    ) &&
                    salesBriefing.today_focus.length >
                      0 && (

                      <div
                        style={{
                          marginBottom:
                            "12px",
                        }}
                      >

                        <div
                          style={{
                            fontSize:
                              "11px",
                            fontWeight:
                              700,
                            marginBottom:
                              "6px",
                          }}
                        >
                          Today's Focus
                        </div>


                        {
                          salesBriefing.today_focus
                            .slice(
                              0,
                              3
                            )
                            .map(
                              (
                                item,
                                index
                              ) => (

                                <div
                                  key={
                                    `${item?.type || "focus"}-${index}`
                                  }
                                  style={{
                                    display:
                                      "flex",
                                    gap:
                                      "8px",
                                    padding:
                                      "5px 0",
                                    fontSize:
                                      "11px",
                                    lineHeight:
                                      1.4,
                                  }}
                                >

                                  <strong>
                                    {
                                      index + 1
                                    }.
                                  </strong>


                                  <span>

                                    <strong>
                                      {
                                        item?.title
                                      }
                                    </strong>

                                    {
                                      item?.reason
                                        ? ` — ${item.reason}`
                                        : ""
                                    }

                                  </span>

                                </div>

                              )
                            )
                        }

                      </div>

                    )
                  }


                  {
                    Array.isArray(
                      salesBriefing?.dont_miss
                    ) &&
                    salesBriefing.dont_miss.length >
                      0 && (

                      <div
                        style={{
                          marginBottom:
                            "12px",
                          padding:
                            "9px 10px",
                          borderRadius:
                            "10px",
                          background:
                            "#fff8e8",
                        }}
                      >

                        <div
                          style={{
                            fontSize:
                              "10px",
                            fontWeight:
                              700,
                            marginBottom:
                              "4px",
                          }}
                        >
                          Don't Miss
                        </div>


                        {
                          salesBriefing.dont_miss
                            .slice(
                              0,
                              3
                            )
                            .map(
                              (
                                item,
                                index
                              ) => (

                                <div
                                  key={
                                    `${item?.type || "alert"}-${index}`
                                  }
                                  style={{
                                    fontSize:
                                      "10px",
                                    lineHeight:
                                      1.4,
                                    marginTop:
                                      index === 0
                                        ? 0
                                        : "3px",
                                  }}
                                >
                                  <strong>
                                    {
                                      item?.label
                                    }:
                                  </strong>
                                  {" "}
                                  {
                                    item?.text
                                  }
                                </div>

                              )
                            )
                        }

                      </div>

                    )
                  }


                  <button
                    type="button"
                    onClick={
                      () =>
                        setShowSalesBriefingTranscript(
                          (
                            previous
                          ) =>
                            !previous
                        )
                    }
                    style={{
                      border:
                        "none",
                      background:
                        "transparent",
                      padding:
                        0,
                      fontSize:
                        "11px",
                      fontWeight:
                        700,
                      cursor:
                        "pointer",
                    }}
                  >
                    {
                      showSalesBriefingTranscript
                        ? "Hide Transcript"
                        : "View Transcript"
                    }
                  </button>


                  {
                    showSalesBriefingTranscript &&
                    salesBriefing?.script && (

                      <div
                        style={{
                          marginTop:
                            "10px",
                          padding:
                            "12px",
                          borderRadius:
                            "10px",
                          background:
                            "#f8fafc",
                          fontSize:
                            "11px",
                          lineHeight:
                            1.6,
                          whiteSpace:
                            "pre-wrap",
                          maxHeight:
                            "240px",
                          overflowY:
                            "auto",
                        }}
                      >
                        {
                          salesBriefing.script
                        }
                      </div>

                    )
                  }

                </div>

              )
            }


            {/* VOICE PLAYER */}

            <SalesVoicePlayer
              audioUrl={
                voiceAudioUrl
              }

              loading={
                isGeneratingVoice
              }

              error={
                voiceGenerationError
              }
            />


            {/* RESPONSE FORMAT */}

            <div
              className=
                "sales-response-options"
            >

              <div
                className=
                  "sales-options-header"
              >

                <strong>
                  How would you like the information?
                </strong>

                <span>
                  Select a response format
                </span>

              </div>


              <div
                className=
                  "sales-options-grid"
              >

                {/* SALES BRIEFING */}

                <button
                  type="button"

                  className={
                    `sales-option-card ${
                      responseMode ===
                        "podcast"
                        ? "selected"
                        : ""
                    }`
                  }

                  disabled={
                    isSalesBusy ||
                    !selectedCustomer?.bmd_code
                  }

                  onClick={
                    handleSalesBriefingClick
                  }
                >

                  <span
                    className=
                      "sales-option-icon"
                  >
                    🎧
                  </span>


                  <span
                    className=
                      "sales-option-content"
                  >

                    <strong>
                      {
                        isGeneratingSalesBriefing
                          ? "Preparing Sales Briefing..."
                          : "Sales Briefing"
                      }
                    </strong>


                    <small>
                      {
                        !selectedCustomer?.bmd_code
                          ? (
                              "Select a customer to generate a personalized briefing."
                            )
                          : (
                              salesBriefing?.customer_code ===
                              selectedCustomer?.bmd_code
                            )
                            ? (
                                "Briefing ready — review today's focus or listen again."
                              )
                            : selectedCustomer?.bmd_name
                              ? (
                                  `Generate pre-visit intelligence for ${selectedCustomer.bmd_name}`
                                )
                              : (
                                  "Generate personalized pre-visit intelligence."
                                )
                      }
                    </small>

                  </span>

                </button>


                {/* VOICE SUMMARY */}

                <button
                  type="button"

                  className={
                    `sales-option-card ${
                      responseMode ===
                        "voice"
                        ? "selected"
                        : ""
                    }`
                  }

                  disabled={
                    isSalesBusy
                  }

                  onClick={
                    () =>
                      handleResponseModeSelect(
                        "voice"
                      )
                  }
                >

                  <span
                    className=
                      "sales-option-icon"
                  >
                    🔊
                  </span>


                  <span
                    className=
                      "sales-option-content"
                  >

                    <strong>
                      Voice Summary
                    </strong>


                    <small>
                      Get the current response as a short voice summary.
                    </small>

                  </span>

                </button>


                {/* TEXT SUMMARY */}

                <button
                  type="button"

                  className={
                    `sales-option-card ${
                      responseMode ===
                        "text"
                        ? "selected"
                        : ""
                    }`
                  }

                  disabled={
                    isSalesBusy
                  }

                  onClick={
                    () =>
                      handleResponseModeSelect(
                        "text"
                      )
                  }
                >

                  <span
                    className=
                      "sales-option-icon"
                  >
                    📄
                  </span>


                  <span
                    className=
                      "sales-option-content"
                  >

                    <strong>
                      Text Summary
                    </strong>


                    <small>
                      View the response as a concise text summary.
                    </small>

                  </span>

                </button>

              </div>


              {salesBriefingError && (

                <div
                  className=
                    "sales-recording-error"
                >

                  {salesBriefingError}

                </div>

              )}

            </div>


            {/* CHAT INPUT */}

            <ChatInput
              onSend={
                handleQuestionSubmit
              }

              disabled={
                isSalesBusy
              }

              placeholder={
                selectedCustomer?.bmd_name
                  ? (
                      `Ask about ${selectedCustomer.bmd_name}, sales trends or previous visits...`
                    )
                  : (
                      "Ask about a customer, sales trend or previous visit..."
                    )
              }
            />


            <div
              className=
                "chat-footer"
            >

              AI-generated sales insights may require business validation.

            </div>

          </div>

        </section>


        {/* ===============================================
            RIGHT CUSTOMER CONTEXT PANEL
            =============================================== */}

        <SalesContextPanel>

          {/* CUSTOMER */}

          <SalesCustomerSelector
            selectedCustomer={
              selectedCustomer
            }

            onCustomerSelect={
              handleCustomerSelect
            }

            disabled={
              isSalesBusy
            }
          />


          {!selectedCustomer && !activeVisit?.visit_id && !recordingStatus.active && (
            <Box sx={{textAlign:"center",px:3,py:5,color:"text.secondary"}}>
              <Box sx={{width:56,height:56,borderRadius:"50%",bgcolor:"action.hover",display:"grid",placeItems:"center",mx:"auto",mb:2,color:"primary.main"}}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 21h18M5 21V5l10-2v18M15 9h4v12M8 8h3M8 12h3M8 16h3"/></svg>
              </Box>
              <Box sx={{fontWeight:700,fontSize:14,color:"text.primary",mb:1}}>Select a customer</Box>
              <Box sx={{fontSize:12,lineHeight:1.6}}>View business performance, explore previous visits or start a new customer visit.</Box>
              <Box sx={{borderTop:"1px solid",borderColor:"divider",mt:3,pt:2,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                {[
                  ["Business snapshot", "M3 20h18M5 16l5-5 4 3 6-9M15 5h5v5"],
                  ["Previous visits", "M3 12a9 9 0 1 1 3 7M3 12V5M3 12h7M12 7v5l3 2"],
                  ["Conversation recording", "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6"]
                ].map(([label, path]) => (
                  <Box key={label} sx={{display:"flex",alignItems:"center",gap:1.25,fontSize:12,lineHeight:1.5}}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
                    {label}
                  </Box>
                ))}
              </Box>
            </Box>
          )}
          <Box hidden={!selectedCustomer && !activeVisit?.visit_id && !recordingStatus.active}>
          <Tabs value={contextView} onChange={(_, value) => setContextView(value)} variant="fullWidth" aria-label="Customer workspace" sx={{minHeight:36, mb:1, '& .MuiTab-root':{minHeight:36,textTransform:"none",fontSize:12}}}>
            <Tab value="customer" label="Customer details" />
            <Tab value="recording" label={recordingStatus.active ? "● Recording active" : "Visit & recording"} />
          </Tabs>
          <Box hidden={contextView !== "customer"}>
          {/* BUSINESS SNAPSHOT */}

          <SalesBusinessSnapshot
            snapshot={
              customerSnapshot
            }

            loading={
              isLoadingCustomerSnapshot
            }

            error={
              customerSnapshotError
            }
          />


          </Box>
          <Box hidden={contextView !== "recording"}>
          {/* VISIT */}

          <SalesVisitPanel
            selectedCustomer={
              selectedCustomer
            }

            activeVisit={
              activeVisit
            }

            isStartingVisit={
              isStartingVisit
            }

            startVisitError={
              startVisitError
            }

            onStartVisit={
              handleStartVisit
            }

            onEndVisit={
              handleEndVisit
            }

            isEndingVisit={
              isEndingVisit
            }

            endVisitError={
              endVisitError
            }

            hasRecordedConversation={
              completedRecordingCount > 0
            }

            disabled={
              isSalesBusy
            }
          />


          {/* RECORDING */}

          <SalesRecordingPanel
            onRecordingStatus={setRecordingStatus}
            disabled={
              !selectedCustomer ||
              !activeVisit?.visit_id ||
              isSalesBusy
            }

            onRecordingReady={
              handleRecordingReady
            }

            onSaveRecording={
              handleSaveRecording
            }

            isSaving={
              isSavingRecording ||
              isTranscribing
            }

            isSaved={
              Boolean(
                savedRecording
              )
            }
          />


          {isSavingRecording && (

            <div
              className=
                "sales-processing-status"
            >

              Saving customer recording...

            </div>

          )}


          {isTranscribing && (

            <div
              className=
                "sales-processing-status"
            >

              Processing customer conversation...

            </div>

          )}


          {completedRecordingCount > 0 &&
           activeVisit?.visit_id &&
           !isSavingRecording &&
           !isTranscribing && (

            <div
              className=
                "sales-processing-status"
            >

              {
                completedRecordingCount === 1
                  ? "1 conversation saved for this visit."
                  : `${completedRecordingCount} conversations saved for this visit.`
              }

              {" "}

              You can record another conversation or finish
              the visit to generate insights.

            </div>

          )}


          {recordingProcessingError && (

            <div
              className=
                "sales-recording-error"
            >

              {recordingProcessingError}

            </div>

          )}


          {/* VISIT INSIGHTS */}

          {completedVisit && (

            <div
              className=
                "sales-processing-status"
            >

              Visit completed successfully. Customer
              conversation insights are available below.

            </div>

          )}


          {visitInsights && completedVisit?.visit_id && (
<VisitReviewPreview key={completedVisit.visit_id} visitId={completedVisit.visit_id} insights={visitInsights} formatInsight={formatVisitInsight} />)}

          </Box>
          </Box>
        </SalesContextPanel>

      </div>

    </Layout>
  );
}


export default SalesApp;
