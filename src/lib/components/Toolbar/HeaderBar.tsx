import React, { useId, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Circle,
  Flex,
  Float,
  HStack,
  Icon,
  IconButton,
  Menu,
  Span,
  Stack,
  Text,
  VisuallyHidden,
} from "@chakra-ui/react";
import {
  ArrowCounterClockwiseIcon,
  BookmarkSimpleIcon,
  CaretDownIcon,
  CheckIcon,
  DotsThreeVerticalIcon,
  DownloadSimpleIcon,
  EyeIcon,
  FloppyDiskIcon,
  FrameCornersIcon,
  ListChecksIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  NotePencilIcon,
  QuestionIcon,
  SidebarSimpleIcon,
  SignatureIcon,
  UsersIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";
import { PDFEditorMode } from "../../PDFEditor";
import { modeLabels } from "./modeLabels";
import { Tooltip } from "./Tooltip";

export type HeaderBarLayout = "mobile" | "tablet" | "desktop";

export interface HeaderBarProps {
  /** Current editor mode */
  mode: PDFEditorMode;
  /** Callback when mode changes */
  onModeChange?: (mode: PDFEditorMode) => void;
  /** Allowed modes to show in the selector. Defaults to all modes. */
  allowedModes?: PDFEditorMode[];
  /** Current zoom percentage */
  zoomPercentage: number;
  /** Callback for zoom in */
  onZoomIn: () => void;
  /** Callback for zoom out */
  onZoomOut: () => void;
  /** Whether zoom in is disabled */
  zoomInDisabled?: boolean;
  /** Whether zoom out is disabled */
  zoomOutDisabled?: boolean;
  /** Callback to fit the document to the available width. */
  onFitZoom?: () => void;
  /** Callback to reset zoom back to 100%. */
  onResetZoom?: () => void;
  /**
   * Hides zoom in/out, the zoom level, Fit to width and Reset zoom: the
   * mobile friendly view is reflowed text, with nothing to zoom.
   */
  zoomControlsHidden?: boolean;
  /** Callback for save action */
  onSave: () => void;
  /** Whether save is in progress */
  isSaving?: boolean;
  /** Label for the Save button (and its aria-label). Defaults to "Save". */
  saveLabel?: string;
  /**
   * Whether there are unsaved changes. Shown as a small status dot on the
   * Save button and in its accessible name.
   */
  isDirty?: boolean;
  /**
   * Optional download action. Desktop: an outline button before Save.
   * Mobile and tablet: an item in the "More actions" menu.
   */
  onDownload?: () => void;
  /** Whether a download is in progress */
  isDownloading?: boolean;
  /**
   * When provided, a quiet "decline to sign" button renders before Save,
   * edit mode only, at every breakpoint. The click just opens PDFEditor's
   * built-in confirm.
   */
  onDecline?: () => void;
  /** Label for the decline button. Defaults to "I can't sign this". */
  declineLabel?: string;
  /** Callback for close action */
  onClose?: () => void;
  /** Document title */
  title?: string;
  /** Current page number */
  currentPage?: number;
  /** Total pages */
  totalPages?: number;
  /**
   * Responsive layout. Falls back to `isMobile ? "mobile" : "desktop"` when
   * omitted.
   */
  layout?: HeaderBarLayout;
  /** Whether on mobile. Superseded by `layout`; kept for compatibility. */
  isMobile?: boolean;
  /**
   * Whether the left (pages) sidebar is open. Drives the sidebar toggle's
   * label and `aria-pressed`, and shows the "3 of 12" page indicator when
   * the sidebar is hidden. When omitted the header tracks it locally
   * (open on desktop, closed on tablet).
   */
  leftSidebarOpen?: boolean;
  /** Shows/hides the left (pages) sidebar. Desktop and tablet only (A8). */
  onToggleLeftSidebar?: () => void;
  /**
   * Opens the recipients panel ("More actions" > Recipients). Mobile and
   * tablet.
   */
  onOpenParties?: () => void;
  /**
   * Opens the host-injected panel ("More actions" > {hostPanelTitle}).
   * Mobile and tablet.
   */
  onOpenHostPanel?: () => void;
  /** Title of the host-injected panel, used for its menu item label. */
  hostPanelTitle?: string;
  /**
   * Signer's field-completion count, e.g. { completed: 2, total: 5 }. Paired
   * with `onOpenProgress` to render the mobile "Progress" button (B1), edit
   * mode only. Rendered only when both are provided.
   */
  progressSummary?: { completed: number; total: number };
  /** Opens the progress drawer. See `progressSummary`. */
  onOpenProgress?: () => void;
  /**
   * True while fields placed in Prepare are unsaved. Shows a note with a
   * Save action at the top of the mode menu, so the user can save before
   * choosing a mode. PDFEditor passes it in Prepare only: there `onSave`
   * is the Prepare save. The blocking "Save your fields first?" dialog
   * still guards the switch itself.
   */
  hasUnsavedBuildChanges?: boolean;
  /**
   * Replays the guided tour for the current mode ("More actions" > Show
   * tour). PDFEditor passes it only when the mode has a tour and the host
   * opted into tours. On desktop it is the More actions menu's only item.
   */
  onShowTour?: () => void;
  /**
   * Holds the mode menu open while true, whatever the user does with it.
   * The Prepare tour's first step uses it to show the real mode cards.
   */
  modeMenuOpen?: boolean;
}

const modeDescriptions: Record<PDFEditorMode, string> = {
  build: "Place fields and choose who signs",
  edit: "Fill in and sign your fields",
  view: "Read-only",
  defaults: "Fill in values to reuse on future documents",
};

const modeIcons: Record<PDFEditorMode, React.ReactElement> = {
  build: <NotePencilIcon />,
  edit: <SignatureIcon />,
  view: <EyeIcon />,
  defaults: <BookmarkSimpleIcon />,
};

const allModes: PDFEditorMode[] = ["build", "edit", "view", "defaults"];

interface OverflowItem {
  value: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

interface ModeMenuProps {
  mode: PDFEditorMode;
  modes: PDFEditorMode[];
  onModeChange?: (mode: PDFEditorMode) => void;
  /** Shows the unsaved-fields note (see HeaderBarProps). */
  hasUnsavedBuildChanges?: boolean;
  onSave?: () => void;
  isSaving?: boolean;
  /** Holds the menu open (see HeaderBarProps.modeMenuOpen). */
  forceOpen?: boolean;
}

const ModeMenu: React.FC<ModeMenuProps> = ({
  mode,
  modes,
  onModeChange,
  hasUnsavedBuildChanges,
  onSave,
  isSaving,
  forceOpen = false,
}) => (
  <Menu.Root
    positioning={{ strategy: "fixed", placement: "bottom-start" }}
    // Controlled only while held open: the menu ignores its own close
    // requests then, and closes when released. Otherwise it is left to
    // manage itself, exactly as before.
    open={forceOpen || undefined}
  >
    <Menu.Trigger asChild>
      <Button
        type="button"
        size="sm"
        variant="outline"
        flexShrink={0}
        data-pdfe-tour="mode-menu"
      >
        {modeLabels[mode]}
        <Icon>
          <CaretDownIcon weight="bold" />
        </Icon>
      </Button>
    </Menu.Trigger>
    <Menu.Positioner>
      <Menu.Content
        minW="72"
        rounded="xl"
        p="2"
        data-pdfe-tour="mode-menu-content"
      >
        {/* Warns before the user picks a mode, rather than only after (the
            dialog). Width 0 + minW full: the note wraps to the cards'
            width instead of stretching the menu. */}
        {hasUnsavedBuildChanges && onSave && (
          <Alert.Root
            status="warning"
            size="sm"
            role="status"
            w="0"
            minW="full"
            mb="2"
          >
            <Alert.Indicator>
              <WarningIcon weight="bold" />
            </Alert.Indicator>
            <Alert.Content gap="2">
              <Alert.Description>
                Your new fields aren't saved yet. They won't appear in Fill
                &amp; Sign or View until you save.
              </Alert.Description>
              {/* A menu item, not a plain button: arrow keys reach it, and
                  Enter on it isn't taken by the menu as picking a mode.
                  closeOnSelect off keeps the menu open after the save, so
                  the user can choose their mode straight away. */}
              <Menu.Item
                value="save-prepared-fields"
                closeOnSelect={false}
                onSelect={onSave}
                disabled={isSaving}
                alignSelf="flex-start"
                w="auto"
                px="3"
                py="1"
                rounded="l2"
                borderWidth="1px"
                borderColor="border.emphasized"
                bg="bg.panel"
                fontWeight="medium"
                cursor="pointer"
                _highlighted={{ bg: "bg.muted" }}
              >
                <Icon boxSize="4">
                  <FloppyDiskIcon />
                </Icon>
                {isSaving ? "Saving" : "Save"}
              </Menu.Item>
            </Alert.Content>
          </Alert.Root>
        )}
        {/* Each mode is a bordered option card (icon tile, label, hint),
            so the choices read as buttons rather than menu text. */}
        <Menu.RadioItemGroup
          value={mode}
          onValueChange={(e) => onModeChange?.(e.value as PDFEditorMode)}
          display="flex"
          flexDirection="column"
          gap="2"
        >
          {modes.map((m) => (
            <Menu.RadioItem
              key={m}
              value={m}
              rounded="l2"
              borderWidth="1px"
              borderColor="border"
              px="3"
              py="2.5"
              gap="3"
              alignItems="center"
              cursor="pointer"
              _highlighted={{ bg: "bg.muted", borderColor: "border.emphasized" }}
              _checked={{ borderColor: "fg", bg: "bg.muted" }}
            >
              <Circle size="8" bg="bg.emphasized" color="fg" flexShrink={0}>
                <Icon boxSize="4">{modeIcons[m]}</Icon>
              </Circle>
              <Stack gap="0" flex="1">
                <Text fontWeight="medium">{modeLabels[m]}</Text>
                <Text color="fg.muted">{modeDescriptions[m]}</Text>
              </Stack>
              {/* Own check on the right: Menu.ItemIndicator is pinned to
                  the item's start and would sit on top of the icon tile. */}
              {m === mode && (
                <Icon boxSize="4" flexShrink={0}>
                  <CheckIcon weight="bold" />
                </Icon>
              )}
            </Menu.RadioItem>
          ))}
        </Menu.RadioItemGroup>
      </Menu.Content>
    </Menu.Positioner>
  </Menu.Root>
);

const OverflowMenu: React.FC<{ items: OverflowItem[] }> = ({ items }) => {
  // Tooltip and Menu share one trigger element, so they must share its id.
  const triggerId = useId();
  return (
    <Menu.Root
      ids={{ trigger: triggerId }}
      positioning={{ strategy: "fixed", placement: "bottom-end" }}
    >
      <Tooltip content="More actions" ids={{ trigger: triggerId }}>
        <Menu.Trigger asChild>
          <IconButton
            type="button"
            aria-label="More actions"
            size="sm"
            variant="outline"
            rounded="full"
            flexShrink={0}
          >
            <DotsThreeVerticalIcon weight="bold" />
          </IconButton>
        </Menu.Trigger>
      </Tooltip>
      <Menu.Positioner>
        <Menu.Content minW="48" rounded="xl">
          {items.map((item) => (
            <Menu.Item
              key={item.value}
              value={item.value}
              rounded="lg"
              disabled={item.disabled}
              onSelect={item.onSelect}
            >
              <Icon color="fg.muted" boxSize="4">
                {item.icon}
              </Icon>
              <Box flex="1">{item.label}</Box>
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
  );
};

interface ZoomButtonProps {
  label: string;
  tooltip: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

const ZoomButton: React.FC<ZoomButtonProps> = ({
  label,
  tooltip,
  onClick,
  disabled,
  children,
}) => (
  <Tooltip content={tooltip}>
    <IconButton
      type="button"
      aria-label={label}
      size="2xs"
      variant="ghost"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </IconButton>
  </Tooltip>
);

export const HeaderBar: React.FC<HeaderBarProps> = ({
  mode,
  onModeChange,
  allowedModes = allModes,
  zoomPercentage,
  onZoomIn,
  onZoomOut,
  zoomInDisabled,
  zoomOutDisabled,
  onFitZoom,
  onResetZoom,
  zoomControlsHidden,
  onSave,
  isSaving,
  isDirty,
  saveLabel = "Save",
  onDownload,
  isDownloading,
  onDecline,
  declineLabel = "I can't sign this",
  onClose,
  title,
  currentPage,
  totalPages,
  layout: layoutProp,
  isMobile,
  leftSidebarOpen,
  onToggleLeftSidebar,
  onOpenParties,
  onOpenHostPanel,
  hostPanelTitle,
  progressSummary,
  onOpenProgress,
  hasUnsavedBuildChanges,
  onShowTour,
  modeMenuOpen,
}) => {
  const layout: HeaderBarLayout = layoutProp ?? (isMobile ? "mobile" : "desktop");
  const mobile = layout === "mobile";

  const availableModes = allModes.filter((m) => allowedModes.includes(m));
  const showModeSelector = availableModes.length > 1;
  // Defaults mode on its own (the host's "your defaults" editor): no menu
  // to switch from, but say which mode this is where the menu would be,
  // so the form doesn't read as a document being filled in.
  const modeLabel =
    availableModes.length === 1 && availableModes[0] === "defaults" ? (
      <Text
        fontWeight="medium"
        color="fg.muted"
        flexShrink={0}
        data-pdfe-mode-label="defaults"
      >
        {modeLabels.defaults}
      </Text>
    ) : null;

  // A8: desktop/tablet sidebar toggle. Controlled via leftSidebarOpen when
  // the host passes it; otherwise tracked locally from the layout default.
  const [localSidebarOpen, setLocalSidebarOpen] = useState(
    layout !== "tablet"
  );
  const sidebarOpen = leftSidebarOpen ?? localSidebarOpen;
  const handleToggleSidebar = () => {
    if (leftSidebarOpen === undefined) setLocalSidebarOpen((open) => !open);
    onToggleLeftSidebar?.();
  };

  const showDecline = mode === "edit" && !!onDecline;
  // B1: mobile and tablet reach the progress panel through this button
  // (desktop shows the right rail inline).
  const showProgress =
    layout !== "desktop" &&
    mode === "edit" &&
    !!progressSummary &&
    !!onOpenProgress;

  // C3: the page count only shows when nothing else does (Pages rail hidden).
  const showPageIndicator =
    !mobile &&
    !sidebarOpen &&
    currentPage !== undefined &&
    totalPages !== undefined &&
    totalPages > 0;

  // Mobile and tablet put the secondary actions in "More actions" (§3.10,
  // §3.13). Desktop has the menu only for "Show tour".
  const partiesHandler = onOpenParties;
  const hostPanelHandler = onOpenHostPanel;
  const overflowItems: OverflowItem[] = [];
  // Desktop shows these inline.
  if (layout !== "desktop") {
    if (partiesHandler) {
      overflowItems.push({
        value: "recipients",
        label: "Recipients",
        icon: <UsersIcon />,
        onSelect: partiesHandler,
      });
    }
    if (hostPanelHandler) {
      overflowItems.push({
        value: "host-panel",
        label: hostPanelTitle || "Open panel",
        icon: <ListChecksIcon />,
        onSelect: hostPanelHandler,
      });
    }
    if (onDownload) {
      overflowItems.push({
        value: "download",
        label: "Download",
        icon: <DownloadSimpleIcon />,
        onSelect: onDownload,
        disabled: isDownloading,
      });
    }
    if (mobile && onFitZoom && !zoomControlsHidden) {
      overflowItems.push({
        value: "fit",
        label: "Fit to width",
        icon: <FrameCornersIcon />,
        onSelect: onFitZoom,
      });
    }
  }
  // Every layout: the only way back into a tour once it has been seen.
  if (onShowTour) {
    overflowItems.push({
      value: "show-tour",
      label: "Show tour",
      icon: <QuestionIcon />,
      onSelect: onShowTour,
    });
  }

  const saveButton = (
    <Button
      type="button"
      size="sm"
      position="relative"
      flexShrink={mobile ? 1 : 0}
      minW={0}
      maxW={mobile ? "40vw" : undefined}
      onClick={onSave}
      loading={isSaving}
      data-pdfe-tour="save"
      loadingText="Saving"
      aria-label={isDirty ? `${saveLabel} (unsaved changes)` : saveLabel}
    >
      <FloppyDiskIcon />
      <Span truncate>{saveLabel}</Span>
      {isDirty && (
        <Float placement="top-end" aria-hidden="true" data-testid="dirty-dot">
          <Circle size="2" bg="orange.solid" />
        </Float>
      )}
    </Button>
  );

  const declineButton = showDecline && (
    <Button
      type="button"
      size="sm"
      variant="outline"
      flexShrink={mobile ? 1 : 0}
      minW={0}
      maxW={mobile ? "32vw" : undefined}
      onClick={onDecline}
      data-pdfe-tour="decline"
    >
      <Span truncate>{declineLabel}</Span>
    </Button>
  );

  const closeButton = onClose && (
    <Tooltip content="Close">
      <IconButton
        type="button"
        aria-label="Close"
        size="sm"
        variant="outline"
        rounded="full"
        flexShrink={0}
        onClick={onClose}
      >
        <XIcon />
      </IconButton>
    </Tooltip>
  );

  const liveRegion = (
    <VisuallyHidden role="status" aria-live="polite">
      {isSaving ? "Saving" : isDirty ? "Unsaved changes" : "All changes saved"}
    </VisuallyHidden>
  );

  // No "0 of 0" when there is nothing to count (the panel still lists the
  // fields), and mobile drops the count once everything is filled: the
  // icon is enough.
  const showProgressCount =
    !!progressSummary &&
    progressSummary.total > 0 &&
    !(mobile && progressSummary.completed >= progressSummary.total);
  const progressButton = showProgress && progressSummary && (
    <Button
      type="button"
      size="sm"
      variant="outline"
      flexShrink={0}
      onClick={onOpenProgress}
      data-pdfe-tour="progress"
      // Mobile drops the word to leave room for the mode switch and Save.
      aria-label={
        mobile && progressSummary.total > 0
          ? `Progress, ${progressSummary.completed} of ${progressSummary.total}`
          : mobile
            ? "Progress"
            : undefined
      }
    >
      {mobile ? <ListChecksIcon /> : "Progress"}
      {showProgressCount && (
        <Badge size="sm" variant="subtle" colorPalette="gray">
          {progressSummary.completed} of {progressSummary.total}
        </Badge>
      )}
    </Button>
  );

  if (mobile) {
    return (
      <Flex
        as="header"
        align="center"
        justify="space-between"
        // A second row when the buttons don't fit, never one over another.
        wrap="wrap"
        gap={2}
        px={3}
        py={2}
        bg="bg.panel"
        borderBottomWidth="1px"
        borderColor="border"
        data-layout={layout}
      >
        <HStack gap={2} minW={0} flexShrink={0}>
          {progressButton}
          {showModeSelector && (
            <ModeMenu
              mode={mode}
              modes={availableModes}
              onModeChange={onModeChange}
              hasUnsavedBuildChanges={hasUnsavedBuildChanges}
              onSave={onSave}
              isSaving={isSaving}
              forceOpen={modeMenuOpen}
            />
          )}
          {modeLabel}
        </HStack>
        <HStack gap={2} minW={0} justify="flex-end" ml="auto">
          {declineButton}
          {saveButton}
          {liveRegion}
          {overflowItems.length > 0 && <OverflowMenu items={overflowItems} />}
          {closeButton}
        </HStack>
      </Flex>
    );
  }

  return (
    <Flex
      as="header"
      align="center"
      justify="space-between"
      gap={3}
      px={4}
      py={2}
      minH="14"
      bg="bg.panel"
      borderBottomWidth="1px"
      borderColor="border"
      data-layout={layout}
    >
      <HStack gap={2} flex="1" minW={0}>
        {onToggleLeftSidebar && (
          <Tooltip
            content={sidebarOpen ? "Hide pages panel" : "Show pages panel"}
          >
            <IconButton
              type="button"
              size="sm"
              variant="ghost"
              aria-label={sidebarOpen ? "Hide pages panel" : "Show pages panel"}
              aria-pressed={sidebarOpen}
              onClick={handleToggleSidebar}
            >
              <SidebarSimpleIcon />
            </IconButton>
          </Tooltip>
        )}
        {showModeSelector && (
          <ModeMenu
            mode={mode}
            modes={availableModes}
            onModeChange={onModeChange}
            hasUnsavedBuildChanges={hasUnsavedBuildChanges}
            onSave={onSave}
            isSaving={isSaving}
            forceOpen={modeMenuOpen}
          />
        )}
        {modeLabel}
        {title && (
          <Text fontWeight="medium" truncate minW={0}>
            {title}
          </Text>
        )}
      </HStack>

      <HStack gap={1} flexShrink={0}>
        {showPageIndicator && (
          <Text color="fg.muted" whiteSpace="nowrap" mr={2}>
            {currentPage} of {totalPages}
          </Text>
        )}
        {!zoomControlsHidden && (
          <>
            <ZoomButton
              label="Zoom out"
              tooltip="Zoom out · Ctrl -"
              onClick={onZoomOut}
              disabled={zoomOutDisabled}
            >
              <MagnifyingGlassMinusIcon />
            </ZoomButton>
            <Text minW="10" textAlign="center" color="fg.muted">
              {zoomPercentage}%
            </Text>
            <ZoomButton
              label="Zoom in"
              tooltip="Zoom in · Ctrl +"
              onClick={onZoomIn}
              disabled={zoomInDisabled}
            >
              <MagnifyingGlassPlusIcon />
            </ZoomButton>
            {onFitZoom && (
              <ZoomButton label="Fit to width" tooltip="Fit to width" onClick={onFitZoom}>
                <FrameCornersIcon />
              </ZoomButton>
            )}
            {onResetZoom && (
              <ZoomButton
                label="Reset zoom to 100%"
                tooltip="Reset zoom to 100% · Ctrl 0"
                onClick={onResetZoom}
              >
                <ArrowCounterClockwiseIcon />
              </ZoomButton>
            )}
          </>
        )}
      </HStack>

      <HStack gap={2} flex="1" justify="flex-end" minW={0}>
        {layout === "desktop" && onDownload && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            flexShrink={0}
            onClick={onDownload}
            loading={isDownloading}
            aria-label={isDownloading ? "Downloading" : undefined}
          >
            <DownloadSimpleIcon />
            Download
          </Button>
        )}
        {progressButton}
        {declineButton}
        {saveButton}
        {liveRegion}
        {overflowItems.length > 0 && <OverflowMenu items={overflowItems} />}
        {closeButton}
      </HStack>
    </Flex>
  );
};

export default HeaderBar;
