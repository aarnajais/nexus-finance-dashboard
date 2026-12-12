
/* =========================================
   NEXUS — CUSTOM TOAST NOTIFICATIONS
========================================= */

(function () {

    // Prevent duplicate initialization
    if (window.showToast) return;

    // Add toast styles
    const toastStyles = document.createElement("style");

    toastStyles.textContent = `
        #nexus-toast-container {
            position: fixed;
            top: 24px;
            right: 24px;
            z-index: 99999;
            display: flex;
            flex-direction: column;
            gap: 12px;
            width: min(360px, calc(100vw - 32px));
            pointer-events: none;
        }

        .nexus-toast {
            display: flex;
            align-items: center;
            gap: 13px;
            padding: 16px 17px;
            background: #172337;
            color: #f8fafc;
            border: 1px solid rgba(255,255,255,0.10);
            border-radius: 13px;
            box-shadow: 0 12px 35px rgba(0,0,0,0.22);
            font-family: inherit;
            font-size: 13px;
            line-height: 1.5;
            pointer-events: auto;
            opacity: 0;
            transform: translateX(25px);
            transition: opacity 0.25s ease, transform 0.25s ease;
        }

        .nexus-toast.show {
            opacity: 1;
            transform: translateX(0);
        }

        .nexus-toast-icon {
            font-size: 19px;
            font-weight: 700;
            flex-shrink: 0;
        }

        .nexus-toast-message {
            flex: 1;
            overflow-wrap: anywhere;
        }

        .nexus-toast-close {
            background: transparent;
            border: none;
            color: #94a3b8;
            font-size: 19px;
            cursor: pointer;
            padding: 0 2px;
        }

        .nexus-toast-close:hover {
            color: white;
        }

        .nexus-toast.success {
            border-left: 4px solid #22c55e;
        }

        .nexus-toast.error {
            border-left: 4px solid #ef4444;
        }

        .nexus-toast.warning {
            border-left: 4px solid #f59e0b;
        }

        .nexus-toast.info {
            border-left: 4px solid #3b82f6;
        }

        @media (max-width: 600px) {
            #nexus-toast-container {
                top: 15px;
                right: 16px;
            }
        }
    `;

    document.head.appendChild(toastStyles);

    // Create toast container
    const container = document.createElement("div");
    container.id = "nexus-toast-container";
    container.setAttribute("aria-live", "polite");
    container.setAttribute("aria-relevant", "additions");
    document.body.appendChild(container);

    // Global toast function
    window.showToast = function (
        message,
        type = "info",
        duration = 3500
    ) {

        const icons = {
            success: "✓",
            error: "✕",
            warning: "!",
            info: "i"
        };

        const validTypes = ["success", "error", "warning", "info"];

        if (!validTypes.includes(type)) {
            type = "info";
        }

        const toast = document.createElement("div");
        toast.className = `nexus-toast ${type}`;
        toast.setAttribute("role", type === "error" ? "alert" : "status");

        const icon = document.createElement("span");
        icon.className = "nexus-toast-icon";
        icon.textContent = icons[type];

        const text = document.createElement("span");
        text.className = "nexus-toast-message";
        text.textContent = String(message);

        const closeButton = document.createElement("button");
        closeButton.className = "nexus-toast-close";
        closeButton.textContent = "×";
        closeButton.setAttribute("aria-label", "Dismiss notification");

        toast.append(icon, text, closeButton);
        container.appendChild(toast);

        requestAnimationFrame(() => {
            toast.classList.add("show");
        });

        let timeout;

        function removeToast() {
            clearTimeout(timeout);
            toast.classList.remove("show");

            setTimeout(() => {
                toast.remove();
            }, 250);
        }

        closeButton.addEventListener("click", removeToast);

        if (duration > 0) {
            timeout = setTimeout(removeToast, duration);
        }

        return toast;
    };

})();
