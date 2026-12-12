"use client";

import { useState } from "react";
import { Modal } from "./modal";
import { Button } from "./button";
import { useI18n } from "@/lib/i18n";

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

/**
 * Dialog konfirmasi bergaya aplikasi (pengganti window.confirm).
 * const { confirm, dialog } = useConfirm();
 * if (await confirm({ message: "Hapus?", danger: true })) { ... }
 * Render {dialog} sekali di JSX.
 */
export function useConfirm() {
  const { t } = useI18n();
  const [state, setState] = useState<{ opts: ConfirmOptions; resolve: (v: boolean) => void } | null>(null);

  const confirm = (opts: ConfirmOptions) =>
    new Promise<boolean>((resolve) => setState({ opts, resolve }));

  const close = (value: boolean) => {
    state?.resolve(value);
    setState(null);
  };

  const dialog = (
    <Modal open={state !== null} onClose={() => close(false)} title={state?.opts.title}>
      {state && (
        <div className="flex flex-col items-center gap-4 text-center">
          <img src="/cats/cat-gray.png" alt="" className="h-14 w-14 object-contain" />
          <p className="text-sm font-bold text-muted-foreground">{state.opts.message}</p>
          <div className="flex w-full gap-2">
            <Button variant="soft" className="flex-1" onClick={() => close(false)}>
              {state.opts.cancelLabel ?? t("common.cancel")}
            </Button>
            <Button
              variant={state.opts.danger ? "danger" : "puffy"}
              className="flex-1"
              onClick={() => close(true)}
            >
              {state.opts.confirmLabel ?? t("common.delete")}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );

  return { confirm, dialog };
}
