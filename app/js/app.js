let currentModificationOrigin;
let currentCaseType;
let currentRecordId;
let currentAccountID;

let cachedFileEid = null;
let cachedFilePassport = null;
let cachedFileTl = null;
let toastTimeout;

async function executeAttachment(sectionKey, file) {
    if (!file) return;

    try {
        await ZOHO.CRM.API.attachFile({
            Entity: "FTA_Compliances",
            RecordID: currentRecordId,
            File: {
                Name: file.name,
                Content: await new Promise((resolve, reject) => {
                    const reader = new FileReader();

                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsArrayBuffer(file);
                })
            }
        });

        console.log(`Attachment success for: ${sectionKey}`);
    } catch (err) {
        console.error(`Attachment error for: ${sectionKey}`, err);
    }
}

function showToast(type, title, message, duration = 6200) {
    const toast = document.getElementById("toast");
    const iconSuccess = document.getElementById("toast-icon-success");
    const iconError = document.getElementById("toast-icon-error");
    const progressBar = document.getElementById("toast-progress-bar");

    document.getElementById("toast-title").textContent = title;
    document.getElementById("toast-message").textContent = message;

    toast.classList.remove(
        "toast-success",
        "toast-error",
        "toast-show",
        "toast-hide",
        "hidden"
    );

    if (type === "success") {
        iconSuccess.classList.remove("hidden");
        iconError.classList.add("hidden");
        toast.classList.add("toast-success");

        progressBar.classList.remove("bg-red-500");
        progressBar.classList.add("bg-emerald-500");
    } else {
        iconSuccess.classList.add("hidden");
        iconError.classList.remove("hidden");
        toast.classList.add("toast-error");

        progressBar.classList.remove("bg-emerald-500");
        progressBar.classList.add("bg-red-500");
    }

    void toast.offsetWidth;
    toast.classList.add("toast-show");

    progressBar.style.animation = "none";
    void progressBar.offsetWidth;
    progressBar.style.animation =
        `toastProgress ${duration}ms linear forwards`;

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("toast-show");
        toast.classList.add("toast-hide");

        setTimeout(() => {
            toast.classList.add("hidden");
        }, 300);
    }, duration);
}

function populateCountrySelects(
    countries,
    selectedNationality = ""
) {
    console.log("Populating country selects...");

    const nationalitySelects =
        document.querySelectorAll(".nationality-field");
    const passportCountrySelect =
        document.getElementById("field-pp-country");

    nationalitySelects.forEach(select => {
        select.innerHTML =
            '<option value="">-- Select Country --</option>';

        countries.forEach(country => {
            const option =
                document.createElement("option");

            option.value = country;
            option.textContent = country;

            if (country === selectedNationality) {
                option.selected = true;
            }

            select.appendChild(option);
        });
    });

    if (passportCountrySelect) {
        passportCountrySelect.innerHTML =
            '<option value="">-- Select Country --</option>';

        countries.forEach(country => {
            const option =
                document.createElement("option");

            option.value = country;
            option.textContent = country;

            if (country === selectedNationality) {
                option.selected = true;
            }

            passportCountrySelect.appendChild(option);
        });
    }
}

ZOHO.embeddedApp.on("PageLoad", async function (entity) {
    console.log("Page Load Triggered");

    ZOHO.CRM.UI.Resize({
        height: "550",
        width: "1100"
    });

    currentRecordId = entity.data?.recordId;
    await initPortal();
});

ZOHO.embeddedApp.init();

async function initPortal() {
    console.log("Initializing Portal...");

    try {
        const args = {
            arguments: "{}"
        };

        console.log(
            "Calling fta_case_get_countries with args:",
            args
        );

        const countryResponse =
            await ZOHO.CRM.FUNCTIONS.execute(
                "fta_case_get_countries",
                args
            );

        console.log(
            "fta_case_get_countries response:",
            countryResponse
        );

        if (countryResponse?.details?.output) {
            const responseData =
                JSON.parse(countryResponse.details.output);

            const countries =
                responseData.data
                    .map(item => item.Data)
                    .sort();

            populateCountrySelects(countries);
        }

        await fetchData();

        document
            .getElementById("initial-preloader")
            ?.classList.add("fade-out");

        document
            .getElementById("main-portal")
            ?.classList.replace(
                "opacity-0",
                "opacity-100"
            );
    } catch (err) {
        console.error("Initialization error:", err);
    }
}

async function fetchData() {
    console.log(
        "Fetching case record data for ID:",
        currentRecordId
    );

    try {
        const args = {
            arguments: JSON.stringify({
                fta_id: currentRecordId
            })
        };

        console.log(
            "Calling fta_get_case_get_record with args:",
            args
        );

        const response =
            await ZOHO.CRM.FUNCTIONS.execute(
                "fta_get_case_get_record",
                args
            );

        console.log(
            "fta_get_case_get_record response:",
            response
        );

        if (response?.details?.output) {
            const data =
                JSON.parse(response.details.output);

            currentAccountID = data.account_id;
            currentModificationOrigin =
                data.modification_origin;
            currentCaseType =
                data.case_type;

            renderPortal(data);
        }
    } catch (err) {
        console.error("Fetch error:", err);
    }
}

function formatDateForInput(dateStr) {
    if (!dateStr) return "";

    const date = new Date(dateStr);

    return isNaN(date.getTime())
        ? ""
        : date.toISOString().split("T")[0];
}

function clearFields(sectionKey) {
    console.log(
        "Clearing fields for section:",
        sectionKey
    );

    if (sectionKey === "eid") {
        document.getElementById("eid-dob").value = "";
        document.getElementById("eid-nationality").value = "";
        document.getElementById("field-eid-number").value = "";
        document.getElementById("field-eid-issue").value = "";
        document.getElementById("field-eid-expiry").value = "";
    } else if (sectionKey === "passport") {
        document.getElementById("pp-dob").value = "";
        document.getElementById("pp-nationality").value = "";
        document.getElementById("field-pp-number").value = "";
        document.getElementById("field-pp-country").value = "";
        document.getElementById("field-pp-issue").value = "";
        document.getElementById("field-pp-expiry").value = "";
    } else if (sectionKey === "tl") {
        document.getElementById("tl-name").value = "";
        document.getElementById("tl-license-number").value = "";
        document.getElementById("tl-start-date").value = "";
        document.getElementById("tl-expiry-date").value = "";
    }
}

async function handleFileSelected(
    inputElement,
    sectionKey
) {
    const file = inputElement.files?.[0];
    if (!file) return;

    console.log(
        "File selected for:",
        sectionKey
    );

    clearFields(sectionKey);

    if (sectionKey === "eid") {
        cachedFileEid = file;
    } else if (sectionKey === "passport") {
        cachedFilePassport = file;
    } else if (sectionKey === "tl") {
        cachedFileTl = file;
    }

    await handleOcrUpload(sectionKey);
}

async function handleOcrUpload(sectionKey) {
    const overlay =
        document.getElementById("loading-overlay");
    const statusText =
        document.getElementById("loading-status-text");
    const progressBar =
        document.getElementById("loading-progress");
    const progressText =
        document.getElementById("progress-percent");
    const prompt =
        document.getElementById(
            `attach-${sectionKey}-prompt`
        );

    statusText.textContent =
        "Uploading Attachment...";
    progressBar.style.width = "30%";
    progressText.textContent = "30%";
    overlay.classList.remove("hidden");

    prompt.className =
        "mt-3 p-3 rounded-lg text-[10px] font-black uppercase tracking-widest border-l-4 animate-pulse-slow bg-amber-50 text-amber-700 border-amber-500";
    prompt.textContent =
        "Processing document, please wait...";
    prompt.classList.remove("hidden");

    let file = null;

    if (sectionKey === "eid") {
        file = cachedFileEid;
    } else if (sectionKey === "passport") {
        file = cachedFilePassport;
    } else if (sectionKey === "tl") {
        file = cachedFileTl;
    }

    const validatorMap = {
        passport:
            "ta_pp_ocr_zia_validator_v2",
        eid:
            "ta_eid_visa_ocr_zia_validator_v2_1",
        tl:
            "ta_tl_ocr_zia_validator_iza"
    };

    try {
        const fileUploadArgs = {
            CONTENT_TYPE: "multipart",
            PARTS: [
                {
                    headers:
                        {
                            "Content-Disposition":
                                "file;"
                        },
                    content: "__FILE__"
                }
            ],
            FILE: {
                fileParam: "content",
                file: file
            }
        };

        const uploadResponse =
            await ZOHO.CRM.API.uploadFile(
                fileUploadArgs
            );

        const fileId =
            uploadResponse?.data?.[0]
                ?.details?.id;

        console.log(
            "File uploaded successfully. File ID:",
            fileId
        );

        statusText.textContent =
            "Scanning File...";
        progressBar.style.width = "70%";
        progressText.textContent = "70%";

        const validatorArgs = {
            arguments: JSON.stringify({
                fta_id:
                    String(currentRecordId),
                file_id:
                    String(fileId)
            })
        };

        const functionName =
            validatorMap[sectionKey];

        const validatorResult =
            await ZOHO.CRM.FUNCTIONS.execute(
                functionName,
                validatorArgs
            );

        console.log(
            `${functionName} response:`,
            validatorResult
        );

        const data =
            validatorResult?.details?.output
                ? JSON.parse(
                    validatorResult.details.output
                )
                : null;

        if (
            !data ||
            data.status !== "success"
        ) {
            throw new Error(
                "OCR validation failed"
            );
        }

        progressBar.style.width = "100%";
        progressText.textContent = "100%";

        if (sectionKey === "passport") {
            if (data.pp_number) {
                document.getElementById(
                    "field-pp-number"
                ).value = data.pp_number;
            }

            if (data.pp_issuing_country) {
                document.getElementById(
                    "field-pp-country"
                ).value =
                    data.pp_issuing_country;
            }

            if (data.pp_issued_date) {
                document.getElementById(
                    "field-pp-issue"
                ).value =
                    data.pp_issued_date;
            }

            if (data.pp_expiry_date) {
                document.getElementById(
                    "field-pp-expiry"
                ).value =
                    data.pp_expiry_date;
            }
        } else if (sectionKey === "eid") {
            if (data.eid_number) {
                document.getElementById(
                    "field-eid-number"
                ).value = data.eid_number;
            }

            if (data.eid_issued_date) {
                document.getElementById(
                    "field-eid-issue"
                ).value =
                    data.eid_issued_date;
            }

            if (data.eid_expiry_date) {
                document.getElementById(
                    "field-eid-expiry"
                ).value =
                    data.eid_expiry_date;
            }
        } else if (sectionKey === "tl") {
            if (data.tl_name) {
                document.getElementById(
                    "tl-name"
                ).value = data.tl_name;
            }

            if (data.tl_license_number) {
                document.getElementById(
                    "tl-license-number"
                ).value =
                    data.tl_license_number;
            }

            if (data.tl_start_date) {
                document.getElementById(
                    "tl-start-date"
                ).value =
                    data.tl_start_date;
            }

            if (data.tl_expiry_date) {
                document.getElementById(
                    "tl-expiry-date"
                ).value =
                    data.tl_expiry_date;
            }
        }

        if (data.nationality) {
            if (sectionKey === "passport") {
                document.getElementById(
                    "pp-nationality"
                ).value =
                    data.nationality;
            } else if (sectionKey === "eid") {
                document.getElementById(
                    "eid-nationality"
                ).value =
                    data.nationality;
            }
        }

        if (data.date_of_birth) {
            if (sectionKey === "passport") {
                document.getElementById(
                    "pp-dob"
                ).value =
                    data.date_of_birth;
            } else if (sectionKey === "eid") {
                document.getElementById(
                    "eid-dob"
                ).value =
                    data.date_of_birth;
            }
        }

        prompt.classList.remove(
            "animate-pulse-slow",
            "bg-amber-50",
            "text-amber-700",
            "border-amber-500"
        );

        prompt.classList.add(
            "bg-emerald-50",
            "text-emerald-700",
            "border-emerald-500"
        );

        prompt.textContent =
            "Data successfully extracted. Please verify all information carefully.";
    } catch (err) {
        console.error(
            "OCR Process Error:",
            err
        );

        clearFields(sectionKey);

        prompt.classList.remove(
            "animate-pulse-slow",
            "bg-amber-50",
            "text-amber-700",
            "border-amber-500"
        );

        prompt.classList.add(
            "bg-red-50",
            "text-red-700",
            "border-red-500"
        );

        prompt.textContent =
            "Sorry, I couldn't read the file. Please upload a clearer file or type the information manually.";
    } finally {
        setTimeout(() => {
            overlay.classList.add("hidden");
        }, 500);
    }
}

function renderPortal(data) {
    console.log("Rendering portal data...");

    document.getElementById(
        "field-account-name"
    ).textContent =
        data.account_name || "N/A";

    document.getElementById(
        "field-client-name"
    ).textContent =
        data.client_name || "N/A";

    document.getElementById(
        "field-document-type"
    ).textContent =
        data.document_type || "N/A";

    const isThirtyDaysExpiry =
        data.case_source ===
        "30 Days before expiry";

    const shouldPopulate =
        !!data.case_source &&
        !isThirtyDaysExpiry;

    const dobValue = shouldPopulate
        ? formatDateForInput(
            data.date_of_birth
        )
        : "";

    document.getElementById(
        "eid-dob"
    ).value = dobValue;

    document.getElementById(
        "pp-dob"
    ).value = dobValue;

    populateCountrySelects(
        Array.from(
            document.querySelectorAll(
                ".nationality-field"
            )[0]?.options || []
        )
            .slice(1)
            .map(option => option.value),
        shouldPopulate
            ? data.nationality
            : ""
    );

    document.getElementById(
        "eid-nationality"
    ).value =
        shouldPopulate
            ? (data.nationality || "")
            : "";

    document.getElementById(
        "pp-nationality"
    ).value =
        shouldPopulate
            ? (data.nationality || "")
            : "";

    document.getElementById(
        "field-eid-number"
    ).value =
        shouldPopulate
            ? (data.eid_number || "")
            : "";

    document.getElementById(
        "field-eid-issue"
    ).value =
        shouldPopulate
            ? formatDateForInput(
                data.eid_issued_date
            )
            : "";

    document.getElementById(
        "field-eid-expiry"
    ).value =
        shouldPopulate
            ? formatDateForInput(
                data.eid_expiry_date
            )
            : "";

    document.getElementById(
        "field-pp-number"
    ).value =
        shouldPopulate
            ? (data.pp_number || "")
            : "";

    document.getElementById(
        "field-pp-country"
    ).value =
        shouldPopulate
            ? (data.pp_issuing_country || "")
            : "";

    document.getElementById(
        "field-pp-issue"
    ).value =
        shouldPopulate
            ? formatDateForInput(
                data.pp_issued_date
            )
            : "";

    document.getElementById(
        "field-pp-expiry"
    ).value =
        shouldPopulate
            ? formatDateForInput(
                data.pp_expiry_date
            )
            : "";

    document.getElementById(
        "tl-name"
    ).value =
        shouldPopulate
            ? (data.tl_name || "")
            : "";

    document.getElementById(
        "tl-license-number"
    ).value =
        shouldPopulate
            ? (data.tl_license_number || "")
            : "";

    document.getElementById(
        "tl-start-date"
    ).value =
        shouldPopulate
            ? formatDateForInput(
                data.tl_start_date
            )
            : "";

    document.getElementById(
        "tl-expiry-date"
    ).value =
        shouldPopulate
            ? formatDateForInput(
                data.tl_expiry_date
            )
            : "";

    const docType =
        (data.document_type || "")
            .toLowerCase();

    document
        .getElementById("section-eid")
        .classList.toggle(
            "hidden",
            !(
                docType.includes("eid") ||
                docType.includes("visa")
            )
        );

    document
        .getElementById("section-passport")
        .classList.toggle(
            "hidden",
            !docType.includes("passport")
        );

    document
        .getElementById("section-tl")
        .classList.toggle(
            "hidden",
            !docType.includes(
                "trade license"
            )
        );

    [
        "attach-eid",
        "attach-passport",
        "attach-tl"
    ].forEach(id => {
        document
            .getElementById(id)
            .classList.toggle(
                "hidden",
                shouldPopulate
            );
    });
}

async function submitForm() {
    console.log("Submitting form...");

    document
        .querySelectorAll(".error-text")
        .forEach(element => {
            element.remove();
        });

    const fieldsToValidate = [];

    const docType =
        document
            .getElementById(
                "field-document-type"
            )
            .textContent
            .toLowerCase();

    const eidSection =
        document.getElementById(
            "section-eid"
        );
    const passportSection =
        document.getElementById(
            "section-passport"
        );
    const tlSection =
        document.getElementById(
            "section-tl"
        );

    const isTradeLicense =
        !tlSection.classList.contains(
            "hidden"
        );

    if (!isTradeLicense) {
        if (
            docType.includes("eid") ||
            docType.includes("visa")
        ) {
            fieldsToValidate.push({
                id: "#eid-dob",
                label: "Date of Birth"
            });

            fieldsToValidate.push({
                id: "#eid-nationality",
                label: "Nationality"
            });
        } else if (
            docType.includes("passport")
        ) {
            fieldsToValidate.push({
                id: "#pp-dob",
                label: "Date of Birth"
            });

            fieldsToValidate.push({
                id: "#pp-nationality",
                label: "Nationality"
            });
        }
    }

    if (
        !eidSection.classList.contains(
            "hidden"
        )
    ) {
        fieldsToValidate.push({
            id: "#field-eid-number",
            label: "EID Number"
        });

        fieldsToValidate.push({
            id: "#field-eid-issue",
            label: "Issue Date"
        });

        fieldsToValidate.push({
            id: "#field-eid-expiry",
            label: "Expiry Date"
        });
    }

    if (
        !passportSection.classList.contains(
            "hidden"
        )
    ) {
        fieldsToValidate.push({
            id: "#field-pp-number",
            label: "Passport Number"
        });

        fieldsToValidate.push({
            id: "#field-pp-country",
            label: "Issuing Country"
        });

        fieldsToValidate.push({
            id: "#field-pp-issue",
            label: "Issue Date"
        });

        fieldsToValidate.push({
            id: "#field-pp-expiry",
            label: "Expiry Date"
        });
    }

    if (
        !tlSection.classList.contains(
            "hidden"
        )
    ) {
        fieldsToValidate.push({
            id: "#tl-name",
            label: "License Name"
        });

        fieldsToValidate.push({
            id: "#tl-license-number",
            label: "License Number"
        });

        fieldsToValidate.push({
            id: "#tl-start-date",
            label: "Start Date"
        });

        fieldsToValidate.push({
            id: "#tl-expiry-date",
            label: "Expiry Date"
        });
    }

    let isValid = true;

    fieldsToValidate.forEach(field => {
        const element =
            document.querySelector(field.id);

        if (
            !element ||
            !element.value ||
            element.value.trim() === ""
        ) {
            isValid = false;

            if (element?.parentNode) {
                const errorMessage =
                    document.createElement(
                        "div"
                    );

                errorMessage.className =
                    "error-text text-red-600 text-[10px] mt-1 font-bold";

                errorMessage.textContent =
                    `${field.label} is required.`;

                element.parentNode.appendChild(
                    errorMessage
                );
            }
        }
    });

    if (
        currentCaseType &&
        currentCaseType
            .toLowerCase() === "external"
    ) {
        const attachmentSections =
            ["eid", "passport", "tl"];

        attachmentSections.forEach(key => {
            const section =
                document.getElementById(
                    `section-${key}`
                );

            const attachment =
                document.getElementById(
                    `attach-${key}`
                );

            if (
                section &&
                !section.classList.contains(
                    "hidden"
                ) &&
                attachment &&
                !attachment.classList.contains(
                    "hidden"
                )
            ) {
                let file = null;

                if (key === "eid") {
                    file = cachedFileEid;
                } else if (
                    key === "passport"
                ) {
                    file =
                        cachedFilePassport;
                } else {
                    file = cachedFileTl;
                }

                if (!file) {
                    isValid = false;

                    const input =
                        document.getElementById(
                            `attach-${key}-input`
                        );

                    if (input?.parentNode) {
                        const errorMessage =
                            document.createElement(
                                "div"
                            );

                        errorMessage.className =
                            "error-text text-red-600 text-[10px] mt-1 font-bold";

                        errorMessage.textContent =
                            "Attachment is required for external cases.";

                        input.parentNode.appendChild(
                            errorMessage
                        );
                    }
                }
            }
        });
    }

    if (!isValid) {
        console.warn(
            "Save stopped: required fields or attachments are missing."
        );
        return;
    }

    const savingOverlay =
        document.getElementById(
            "loading-overlay"
        );
    const savingStatusText =
        document.getElementById(
            "loading-status-text"
        );
    const savingProgressContainer =
        document.querySelector(
            ".progress-bar-container"
        );
    const savingProgressPercent =
        document.getElementById(
            "progress-percent"
        );

    savingStatusText.textContent =
        "Updating Record...";

    if (savingProgressContainer) {
        savingProgressContainer
            .style.display = "none";
    }

    if (savingProgressPercent) {
        savingProgressPercent
            .style.display = "none";
    }

    savingOverlay.classList.remove(
        "hidden"
    );

    let dobInput = null;
    let nationalityInput = null;

    if (
        docType.includes("eid") ||
        docType.includes("visa")
    ) {
        dobInput =
            document.getElementById(
                "eid-dob"
            );

        nationalityInput =
            document.getElementById(
                "eid-nationality"
            );
    } else if (
        docType.includes("passport")
    ) {
        dobInput =
            document.getElementById(
                "pp-dob"
            );

        nationalityInput =
            document.getElementById(
                "pp-nationality"
            );
    }

    const recordData = {
        tl_name:
            document.getElementById(
                "tl-name"
            ).value,
        tl_license_number:
            document.getElementById(
                "tl-license-number"
            ).value,
        tl_start_date:
            document.getElementById(
                "tl-start-date"
            ).value,
        tl_expiry_date:
            document.getElementById(
                "tl-expiry-date"
            ).value,
        pp_number:
            document.getElementById(
                "field-pp-number"
            ).value,
        pp_issuing_country:
            document.getElementById(
                "field-pp-country"
            ).value,
        pp_issued_date:
            document.getElementById(
                "field-pp-issue"
            ).value,
        pp_expiry_date:
            document.getElementById(
                "field-pp-expiry"
            ).value,
        eid_number:
            document.getElementById(
                "field-eid-number"
            ).value,
        eid_issued_date:
            document.getElementById(
                "field-eid-issue"
            ).value,
        eid_expiry_date:
            document.getElementById(
                "field-eid-expiry"
            ).value,
        date_of_birth:
            isTradeLicense
                ? ""
                : (dobInput?.value || ""),
        nationality:
            isTradeLicense
                ? ""
                : (
                    nationalityInput?.value ||
                    ""
                ),
        modification_origin:
            currentModificationOrigin ||
            ""
    };

    try {
        const updateArgs = {
            arguments: JSON.stringify({
                action: "update_record",
                account_id:
                    currentAccountID,
                fta_id:
                    currentRecordId,
                affected_record:
                    recordData
            })
        };

        console.log(
            "Calling fta_case_update with args:",
            updateArgs
        );

        const updateResult =
            await ZOHO.CRM.FUNCTIONS.execute(
                "fta_case_update",
                updateArgs
            );

        console.log(
            "fta_case_update response:",
            updateResult
        );

        await executeAttachment(
            "eid",
            cachedFileEid
        );

        await executeAttachment(
            "passport",
            cachedFilePassport
        );

        await executeAttachment(
            "tl",
            cachedFileTl
        );

        showToast(
            "success",
            "Success!",
            "The record has been updated successfully."
        );

        setTimeout(() => {
            closeAndReload();
        }, 1400);
    } catch (err) {
        console.error(
            "Submission error:",
            err
        );

        showToast(
            "error",
            "Update Failed",
            "There was an error updating the record. Please try again."
        );
    } finally {
        savingOverlay.classList.add(
            "hidden"
        );

        if (savingProgressContainer) {
            savingProgressContainer
                .style.display = "";
        }

        if (savingProgressPercent) {
            savingProgressPercent
                .style.display = "";
        }
    }
}

function closeAndReload() {
    $Client.close();
}