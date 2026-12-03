"use client";

import type { ReactNode } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import AddLinkIcon from "@mui/icons-material/AddLink";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";

const AddLink = resolveMuiIcon(AddLinkIcon);

export interface WelcomeStep {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
}

export interface WelcomeModalProps {
  open: boolean;
  onConnect: () => void;
  onDismiss: () => void;
  title?: string;
  description?: ReactNode;
  steps?: WelcomeStep[];
  connectLabel?: string;
  dismissLabel?: string;
  /**
   * DOM id set on the primary CTA button, so an onboarding `GuideArrow` can
   * originate from it (pointing at, e.g., the toolbar Connect button).
   */
  ctaId?: string;
}

/**
 * Domain-neutral onboarding dialog: all copy (title, description, steps, CTA)
 * is supplied by the composing app so it stays white-label. The primary action
 * is wired to the app's "create first connection" flow.
 */
export function WelcomeModal({
  open,
  onConnect,
  onDismiss,
  title,
  description,
  steps = [],
  connectLabel,
  dismissLabel,
  ctaId,
}: Readonly<WelcomeModalProps>) {
  const t = useT();
  const resolvedTitle = title ?? t("welcomeTitle");
  const resolvedConnectLabel = connectLabel ?? t("welcomeConnect");
  const resolvedDismissLabel = dismissLabel ?? t("welcomeDismiss");
  return (
    <Dialog open={open} onClose={onDismiss} maxWidth="sm" fullWidth aria-labelledby="ontoverse-welcome-title">
      <DialogTitle id="ontoverse-welcome-title" sx={{ fontWeight: 700, pb: 1 }}>
        {resolvedTitle}
      </DialogTitle>
      <DialogContent>
        {description ? (
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            {description}
          </Typography>
        ) : null}

        {steps.length ? (
          <List dense disablePadding sx={{ mb: 2 }}>
            {steps.map((step) => (
              <ListItem key={step.title} disableGutters sx={{ alignItems: "flex-start" }}>
                {step.icon ? <ListItemIcon sx={{ minWidth: 36, mt: 0.25 }}>{step.icon}</ListItemIcon> : null}
                <ListItemText
                  primary={step.title}
                  secondary={step.description}
                  secondaryTypographyProps={{ component: "div", variant: "body2", color: "text.secondary" }}
                />
              </ListItem>
            ))}
          </List>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, pt: 0 }}>
        <Button onClick={onDismiss} color="inherit">
          {resolvedDismissLabel}
        </Button>
        <Button id={ctaId} variant="contained" onClick={onConnect} startIcon={AddLink ? <AddLink /> : undefined}>
          {resolvedConnectLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
