# v0.2.16
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }

# =============================================================================
#  patenttroll.py — Decentralized Anti-Patent Abuse Court
#  GenLayer Intelligent Contract (v0.2.16)
# =============================================================================

from genlayer import *
import json

class Contract(gl.Contract):
    """
    PatentTroll Slasher — Decentralized Court against Patent Abuse
    ==============================================================
    Protects tech startups by forcing plaintiffs (Patent Holders) and
    defendants (Startups) to lock stakes. GenLayer AI Validators render
    the patent filing and product documentation, then rule on whether the
    patent is an overly broad/obvious troll or a legitimate infringement.
    """

    # Monotonic dispute counter
    disputes_count: u64

    # State mappings
    dispute_plaintiff:          TreeMap[u64, Address]
    dispute_defendant:          TreeMap[u64, Address]
    dispute_stake:              TreeMap[u64, u256]      # Stake per party (total locked is 2x this)
    dispute_patent_url:         TreeMap[u64, str]       # Google Patent / Gist link
    dispute_product_url:        TreeMap[u64, str]       # Startup Spec / Code Gist link
    dispute_status:             TreeMap[u64, str]       # "OPEN", "STAKED", "RESOLVED_TROLL", "RESOLVED_INFRINGEMENT", "RESOLVED_NO_INFRINGEMENT", "FAILED", "CANCELLED"
    dispute_technical_analysis: TreeMap[u64, str]       # AI Patent Examiner detailed report
    dispute_is_patent_troll:    TreeMap[u64, bool]      # True if AI finds it is a patent troll extortion
    dispute_infringement_found: TreeMap[u64, bool]      # True if AI finds startup product infringes valid patent

    # ═══════════════════════════════════════════════════════════════════
    # CONSTRUCTOR
    # ═══════════════════════════════════════════════════════════════════
    def __init__(self) -> None:
        """
        Constructor. Standard GenLayer initialization.
        Note: TreeMaps are pre-initialized by the VM and must not be assigned here.
        """
        self.disputes_count = 0

    # ═══════════════════════════════════════════════════════════════════
    # PUBLIC METHOD: CREATE DISPUTE (INITIATE LAWSUIT / PREVENTATIVE SUIT)
    # ═══════════════════════════════════════════════════════════════════
    @gl.public.write
    def create_dispute(self, opponent: Address, role: str, url: str) -> int:
        """
        Initiator creates a new dispute and stakes native GEN tokens.
        - opponent: Address of the opposing party.
        - role: "PLAINTIFF" (Patent Holder) or "DEFENDANT" (Startup).
        - url: Evidence URL (Patent URL if PLAINTIFF, Product URL if DEFENDANT).
        """
        stake_val = int(gl.message.value)
        if stake_val <= 0:
            raise UserError("You must lock a positive stake of GEN tokens.")

        role_clean = role.strip().upper()
        if role_clean not in ["PLAINTIFF", "DEFENDANT"]:
            raise UserError("Role must be either PLAINTIFF or DEFENDANT.")

        if len(url.strip()) == 0:
            raise UserError("Evidence URL cannot be empty.")

        did = self.disputes_count

        if role_clean == "PLAINTIFF":
            self.dispute_plaintiff[did] = gl.message.sender_address
            self.dispute_defendant[did] = opponent
            self.dispute_patent_url[did] = url
            self.dispute_product_url[did] = ""
        else:
            self.dispute_defendant[did] = gl.message.sender_address
            self.dispute_plaintiff[did] = opponent
            self.dispute_product_url[did] = url
            self.dispute_patent_url[did] = ""

        self.dispute_stake[did] = stake_val
        self.dispute_status[did] = "OPEN"
        self.dispute_technical_analysis[did] = "Dispute opened. Waiting for opponent to join and match stake."
        self.dispute_is_patent_troll[did] = False
        self.dispute_infringement_found[did] = False

        self.disputes_count = int(did) + 1
        return int(did)

    # ═══════════════════════════════════════════════════════════════════
    # PUBLIC METHOD: JOIN DISPUTE
    # ═══════════════════════════════════════════════════════════════════
    @gl.public.write
    def join_dispute(self, dispute_id: int, url: str) -> None:
        """
        Opponent joins the dispute, matching the initiator's stake exactly
        and submitting their evidence URL.
        """
        if dispute_id < 0 or dispute_id >= int(self.disputes_count):
            raise UserError("Dispute does not exist.")

        status = self.dispute_status.get(dispute_id, "OPEN")
        if status != "OPEN":
            raise UserError("This dispute is not open for joining.")

        required_stake = int(self.dispute_stake.get(dispute_id, 0))
        sent_stake = int(gl.message.value)
        if sent_stake != required_stake:
            raise UserError(f"Incorrect stake. You must send exactly {required_stake} GEN.")

        if len(url.strip()) == 0:
            raise UserError("Evidence URL cannot be empty.")

        plaintiff = self.dispute_plaintiff.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))
        defendant = self.dispute_defendant.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))

        caller = gl.message.sender_address
        patent_url = self.dispute_patent_url.get(dispute_id, "")

        if len(patent_url) == 0:
            # Initiator was DEFENDANT. Caller must be PLAINTIFF.
            if caller != plaintiff:
                raise UserError("Only the registered opponent can join.")
            self.dispute_patent_url[dispute_id] = url
        else:
            # Initiator was PLAINTIFF. Caller must be DEFENDANT.
            if caller != defendant:
                raise UserError("Only the registered opponent can join.")
            self.dispute_product_url[dispute_id] = url

        self.dispute_status[dispute_id] = "STAKED"
        self.dispute_technical_analysis[dispute_id] = "Both parties staked. Dispute ready for AI Patent Court resolution."

    # ═══════════════════════════════════════════════════════════════════
    # PUBLIC METHOD: CANCEL DISPUTE (REFUND INITIATOR IF NO ONE JOINED)
    # ═══════════════════════════════════════════════════════════════════
    @gl.public.write
    def cancel_dispute(self, dispute_id: int) -> None:
        """
        Initiator can cancel the dispute and retrieve their stake as long as
        the opponent hasn't joined.
        """
        if dispute_id < 0 or dispute_id >= int(self.disputes_count):
            raise UserError("Dispute does not exist.")

        status = self.dispute_status.get(dispute_id, "OPEN")
        if status != "OPEN":
            raise UserError("Cannot cancel a dispute that is already joined or resolved.")

        plaintiff = self.dispute_plaintiff.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))
        defendant = self.dispute_defendant.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))

        caller = gl.message.sender_address
        initiator = plaintiff if plaintiff != Address("0x0000000000000000000000000000000000000000") else defendant

        if caller != initiator:
            raise UserError("Only the dispute initiator can cancel.")

        stake = int(self.dispute_stake.get(dispute_id, 0))
        self.dispute_stake[dispute_id] = 0
        self.dispute_status[dispute_id] = "CANCELLED"
        self.dispute_technical_analysis[dispute_id] = "Dispute cancelled by initiator before opponent joined."

        if stake > 0:
            other = gl.get_contract_at(initiator)
            other.emit_transfer(value=u256(stake))

    # ═══════════════════════════════════════════════════════════════════
    # PUBLIC METHOD: RESOLVE DISPUTE (AI COURT PROCESS)
    # ═══════════════════════════════════════════════════════════════════
    @gl.public.write
    def resolve_dispute(self, dispute_id: int) -> None:
        """
        Executes the AI Patent Court consensus mechanism. Renders both the
        patent and product URLs, evaluates them via LLM prompt, reaches
        consensus on core fields, and transfers staked funds to the winner.
        """
        if dispute_id < 0 or dispute_id >= int(self.disputes_count):
            raise UserError("Dispute does not exist.")

        status = self.dispute_status.get(dispute_id, "STAKED")
        if status != "STAKED":
            raise UserError("Dispute must be in STAKED state to resolve.")

        plaintiff = self.dispute_plaintiff.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))
        defendant = self.dispute_defendant.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))
        patent_url = self.dispute_patent_url.get(dispute_id, "")
        product_url = self.dispute_product_url.get(dispute_id, "")

        # ── Non-Deterministic Evaluation Block ────────────────────────
        def leader_fn() -> str:
            # 1. Render patent URL
            try:
                patent_text: str = gl.nondet.web.render(patent_url)
            except Exception as e:
                return json.dumps({
                    "error": f"PATENT_URL_FETCH_FAILED: {str(e)}",
                    "is_patent_troll": False,
                    "infringement_found": False,
                    "technical_analysis": f"Failed to render patent URL: {str(e)}"
                })

            # 2. Render product URL
            try:
                product_text: str = gl.nondet.web.render(product_url)
            except Exception as e:
                return json.dumps({
                    "error": f"PRODUCT_URL_FETCH_FAILED: {str(e)}",
                    "is_patent_troll": False,
                    "infringement_found": False,
                    "technical_analysis": f"Failed to render product URL: {str(e)}"
                })

            p_content = patent_text.strip()[:4000]
            d_content = product_text.strip()[:4000]

            if len(p_content) < 30:
                return json.dumps({
                    "error": "PATENT_TEXT_TOO_SHORT",
                    "is_patent_troll": False,
                    "infringement_found": False,
                    "technical_analysis": "The patent URL returned insufficient content for evaluation."
                })

            if len(d_content) < 30:
                return json.dumps({
                    "error": "PRODUCT_TEXT_TOO_SHORT",
                    "is_patent_troll": False,
                    "infringement_found": False,
                    "technical_analysis": "The product URL returned insufficient content for evaluation."
                })

            # 3. Create the Expert Patent Examiner prompt
            prompt = f"""You are a highly experienced, neutral AI Expert Patent Examiner and Arbitrator.
You are evaluating a patent dispute between a Plaintiff (Patent Holder) and a Defendant (Startup).
Your goal is to read both the patent description and the product documentation, analyze them, and determine whether:
1. The patent is overly broad, obvious, or the lawsuit is a frivolous attempt to extort the startup (meaning is_patent_troll is true).
2. The defendant's product actually infringes upon specific, novel, and concrete technical claims of the patent (meaning infringement_found is true).

Here is the Patent documentation/filing text:
--- PATENT TEXT START ---
{p_content}
--- PATENT TEXT END ---

Here is the Defendant's Product documentation/specs text:
--- PRODUCT TEXT START ---
{d_content}
--- PRODUCT TEXT END ---

Please evaluate the allegations based on:
1. Patent Validity / Broadness: Is the patent describing a generic, obvious concept (e.g. "sending an image over the internet via a button") or does it contain a specific, novel technical invention? If it is a generic concept being used to extort a startup, it represents a Patent Troll.
2. Actual Technical Infringement: Does the startup's product implement the exact novel technical mechanisms described in the patent? Or is the plaintiff twisting broad language to claim infringement where there is none?

Determine the final verdict:
- "is_patent_troll": Set to true ONLY if the patent is overly broad/obvious and/or the lawsuit is a frivolous extortion attempt. If the patent has a legitimate novel claim, set this to false.
- "infringement_found": Set to true if the product actually infringes the legitimate, novel technical claims of the patent. If not, set to false.
- "technical_analysis": Provide a detailed 2-3 sentence analysis of why the patent is or is not a troll, and whether infringement exists.

OUTPUT FORMAT:
Respond ONLY with a valid JSON object matching the schema below. Do not wrap in markdown syntax like ```json, do not write explanations outside JSON.
{{
  "is_patent_troll": true | false,
  "infringement_found": true | false,
  "technical_analysis": "<Your detailed technical comparison and reasoning>"
}}"""

            raw_output = gl.nondet.exec_prompt(prompt)

            # Clean markdown code blocks if any
            cleaned = raw_output.strip()
            if cleaned.startswith("```"):
                lines = cleaned.split("\n")
                inner_lines = []
                for line in lines[1:]:
                    if line.strip() == "```":
                        break
                    inner_lines.append(line)
                cleaned = "\n".join(inner_lines).strip()

            try:
                parsed = json.loads(cleaned)
                is_troll = bool(parsed.get("is_patent_troll", False))
                infringement = bool(parsed.get("infringement_found", False))
                analysis = str(parsed.get("technical_analysis", "No analysis provided.")).strip()

                return json.dumps({
                    "is_patent_troll": is_troll,
                    "infringement_found": infringement,
                    "technical_analysis": analysis[:1000]
                })
            except Exception as e:
                return json.dumps({
                    "error": f"JSON_PARSE_FAILED: {str(e)}",
                    "is_patent_troll": False,
                    "infringement_found": False,
                    "technical_analysis": "AI Patent Examiner output was malformed. Dispute evaluation failed."
                })

        def validator_fn(leader_result: str) -> bool:
            """
            Semantic Legal Consensus. Compares the core boolean outcomes:
            is_patent_troll and infringement_found.
            """
            try:
                leader_data = json.loads(leader_result)
            except Exception:
                return False

            if "error" in leader_data:
                allowed_errors = {
                    "PATENT_URL_FETCH_FAILED",
                    "PRODUCT_URL_FETCH_FAILED",
                    "PATENT_TEXT_TOO_SHORT",
                    "PRODUCT_TEXT_TOO_SHORT",
                    "JSON_PARSE_FAILED"
                }
                return any(err in str(leader_data.get("error", "")) for err in allowed_errors)

            validator_raw = leader_fn()
            try:
                validator_data = json.loads(validator_raw)
            except Exception:
                return True  # Abstain (agree) if local error

            if "error" in validator_data:
                return True  # Abstain if validator gets network/parse error

            leader_troll = bool(leader_data.get("is_patent_troll", False))
            leader_infringe = bool(leader_data.get("infringement_found", False))

            val_troll = bool(validator_data.get("is_patent_troll", False))
            val_infringe = bool(validator_data.get("infringement_found", False))

            # Semantic agreement check on the core booleans
            return (leader_troll == val_troll) and (leader_infringe == val_infringe)

        # Run non-deterministic consensus
        consensus_json = gl.vm.run_nondet_unsafe(leader_fn, validator_fn)

        try:
            res = json.loads(consensus_json)
        except Exception:
            self.dispute_status[dispute_id] = "FAILED"
            self.dispute_technical_analysis[dispute_id] = "AI consensus failed due to unparseable results."
            return

        if "error" in res:
            self.dispute_status[dispute_id] = "FAILED"
            self.dispute_technical_analysis[dispute_id] = str(res.get("technical_analysis", "Consensus failed."))
            return

        is_troll = bool(res.get("is_patent_troll", False))
        infringe = bool(res.get("infringement_found", False))
        analysis = str(res.get("technical_analysis", ""))

        self.dispute_is_patent_troll[dispute_id] = is_troll
        self.dispute_infringement_found[dispute_id] = infringe
        self.dispute_technical_analysis[dispute_id] = analysis

        single_stake = int(self.dispute_stake.get(dispute_id, 0))
        total_payout = single_stake * 2

        # Reset stake to 0 first to protect against double-spending/re-entrancy
        self.dispute_stake[dispute_id] = 0

        contract_balance = int(self.balance)
        payout_val = total_payout if total_payout <= contract_balance else contract_balance

        if is_troll:
            # Plaintiff (Troll) is slashed. Defendant (Startup) receives the payout.
            self.dispute_status[dispute_id] = "RESOLVED_TROLL"
            if payout_val > 0:
                other = gl.get_contract_at(defendant)
                other.emit_transfer(value=u256(payout_val))
        elif infringe:
            # Defendant (Startup) is penalized for infringement. Plaintiff (Patent Holder) receives payout.
            self.dispute_status[dispute_id] = "RESOLVED_INFRINGEMENT"
            if payout_val > 0:
                other = gl.get_contract_at(plaintiff)
                other.emit_transfer(value=u256(payout_val))
        else:
            # Good faith dispute, no infringement. Refund both parties their single_stake.
            self.dispute_status[dispute_id] = "RESOLVED_NO_INFRINGEMENT"
            half_payout = payout_val // 2
            if half_payout > 0:
                other_plaintiff = gl.get_contract_at(plaintiff)
                other_plaintiff.emit_transfer(value=u256(half_payout))

                other_defendant = gl.get_contract_at(defendant)
                other_defendant.emit_transfer(value=u256(half_payout))

    # ═══════════════════════════════════════════════════════════════════
    # READ-ONLY VIEW METHODS
    # ═══════════════════════════════════════════════════════════════════
    @gl.public.view
    def get_disputes_count(self) -> int:
        """
        Returns the total number of disputes.
        """
        return int(self.disputes_count)

    @gl.public.view
    def get_dispute(self, dispute_id: int) -> str:
        """
        Returns a JSON string serialized representation of the dispute.
        """
        if dispute_id < 0 or dispute_id >= int(self.disputes_count):
            return "{}"

        plaintiff = self.dispute_plaintiff.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))
        defendant = self.dispute_defendant.get(dispute_id, Address("0x0000000000000000000000000000000000000000"))
        stake = int(self.dispute_stake.get(dispute_id, 0))
        patent_url = self.dispute_patent_url.get(dispute_id, "")
        product_url = self.dispute_product_url.get(dispute_id, "")
        status = self.dispute_status.get(dispute_id, "OPEN")
        analysis = self.dispute_technical_analysis.get(dispute_id, "")
        is_troll = bool(self.dispute_is_patent_troll.get(dispute_id, False))
        infringe = bool(self.dispute_infringement_found.get(dispute_id, False))

        return json.dumps({
            "id": dispute_id,
            "plaintiff": str(plaintiff),
            "defendant": str(defendant),
            "stake": stake,
            "patent_url": patent_url,
            "product_url": product_url,
            "status": status,
            "technical_analysis": analysis,
            "is_patent_troll": is_troll,
            "infringement_found": infringe
        })
