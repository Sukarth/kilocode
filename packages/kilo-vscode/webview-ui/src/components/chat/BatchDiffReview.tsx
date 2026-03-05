// kilocode_change - new file
/**
 * BatchDiffReview component
 * Displays a combined diff view of ALL file changes across the entire session.
 * Users can expand individual files to see before/after diffs.
 * Accessible via a "Review All Changes" button in the chat input area.
 */

import { Component, For, Show, createSignal, createMemo, createEffect, on } from "solid-js"
import { Dynamic } from "solid-js/web"
import { Button } from "@kilocode/kilo-ui/button"
import { Collapsible } from "@kilocode/kilo-ui/collapsible"
import { Accordion } from "@kilocode/kilo-ui/accordion"
import { DiffChanges } from "@kilocode/kilo-ui/diff-changes"
import { Icon } from "@kilocode/kilo-ui/icon"
import { StickyAccordionHeader } from "@kilocode/kilo-ui/sticky-accordion-header"
import { useDiffComponent } from "@kilocode/kilo-ui/context/diff"
import { useI18n } from "@kilocode/kilo-ui/context/i18n"
import type { WorktreeFileDiff } from "../../types/messages"

function getDirectory(path: string): string {
  const sep = path.includes("/") ? "/" : "\\"
  const idx = path.lastIndexOf(sep)
  return idx === -1 ? "" : path.slice(0, idx + 1)
}

function getFilename(path: string): string {
  const sep = path.includes("/") ? "/" : "\\"
  const idx = path.lastIndexOf(sep)
  return idx === -1 ? path : path.slice(idx + 1)
}

interface BatchDiffReviewProps {
  diffs: WorktreeFileDiff[]
  loading: boolean
  onRefresh: () => void
  onClose: () => void
}

export const BatchDiffReview: Component<BatchDiffReviewProps> = (props) => {
  const i18n = useI18n()
  const diffComponent = useDiffComponent()

  const [open, setOpen] = createSignal(true)
  const [expanded, setExpanded] = createSignal<string[]>([])

  const totalAdditions = createMemo(() => props.diffs.reduce((sum, d) => sum + d.additions, 0))
  const totalDeletions = createMemo(() => props.diffs.reduce((sum, d) => sum + d.deletions, 0))

  return (
    <div data-component="batch-diff-review">
      <div data-slot="batch-diff-header">
        <div data-slot="batch-diff-title">
          <Icon name="git-compare" size="small" />
          <span>Review All Changes</span>
          <span data-slot="batch-diff-summary">
            {props.diffs.length} {props.diffs.length === 1 ? "file" : "files"}
            {" \u2022 "}
            <span data-slot="batch-diff-additions">+{totalAdditions()}</span>
            {" "}
            <span data-slot="batch-diff-deletions">-{totalDeletions()}</span>
          </span>
        </div>
        <div data-slot="batch-diff-actions">
          <Button variant="ghost" size="small" onClick={props.onRefresh} disabled={props.loading}>
            <Icon name="refresh" size="small" />
          </Button>
          <Button variant="ghost" size="small" onClick={props.onClose}>
            <Icon name="close" size="small" />
          </Button>
        </div>
      </div>

      <Show when={props.loading}>
        <div data-slot="batch-diff-loading">Loading diffs...</div>
      </Show>

      <Show when={!props.loading && props.diffs.length === 0}>
        <div data-slot="batch-diff-empty">No file changes in this session yet.</div>
      </Show>

      <Show when={!props.loading && props.diffs.length > 0}>
        <div data-slot="batch-diff-content">
          <Collapsible open={open()} onOpenChange={setOpen} variant="ghost">
            <Collapsible.Trigger>
              <div data-component="session-turn-diffs-trigger">
                <div data-slot="session-turn-diffs-title">
                  <span data-slot="session-turn-diffs-label">All Changes</span>
                  <span data-slot="session-turn-diffs-count">
                    {props.diffs.length} {props.diffs.length === 1 ? "file" : "files"}
                  </span>
                  <div data-slot="session-turn-diffs-meta">
                    <DiffChanges changes={props.diffs} variant="bars" />
                    <Collapsible.Arrow />
                  </div>
                </div>
              </div>
            </Collapsible.Trigger>
            <Collapsible.Content>
              <Show when={open()}>
                <div data-component="session-turn-diffs-content">
                  <Accordion
                    multiple
                    style={{ "--sticky-accordion-offset": "40px" }}
                    value={expanded()}
                    onChange={(value) => setExpanded(Array.isArray(value) ? value : value ? [value] : [])}
                  >
                    <For each={props.diffs}>
                      {(diff) => {
                        const active = createMemo(() => expanded().includes(diff.file))
                        const [visible, setVisible] = createSignal(false)

                        createEffect(
                          on(
                            active,
                            (value) => {
                              if (!value) {
                                setVisible(false)
                                return
                              }
                              requestAnimationFrame(() => {
                                if (active()) setVisible(true)
                              })
                            },
                            { defer: true },
                          ),
                        )

                        return (
                          <Accordion.Item value={diff.file}>
                            <StickyAccordionHeader>
                              <Accordion.Trigger>
                                <div data-slot="session-turn-diff-trigger">
                                  <span data-slot="session-turn-diff-path">
                                    <Show when={diff.file.includes("/")}>
                                      <span data-slot="session-turn-diff-directory">
                                        {`\u202A${getDirectory(diff.file)}\u202C`}
                                      </span>
                                    </Show>
                                    <span data-slot="session-turn-diff-filename">{getFilename(diff.file)}</span>
                                  </span>
                                  <div data-slot="session-turn-diff-meta">
                                    <span data-slot="session-turn-diff-changes">
                                      <DiffChanges changes={diff} />
                                    </span>
                                    <span data-slot="session-turn-diff-chevron">
                                      <Icon name="chevron-down" size="small" />
                                    </span>
                                  </div>
                                </div>
                              </Accordion.Trigger>
                            </StickyAccordionHeader>
                            <Accordion.Content>
                              <Show when={visible()}>
                                <div data-slot="session-turn-diff-view" data-scrollable>
                                  <Dynamic
                                    component={diffComponent}
                                    before={{ name: diff.file, contents: diff.before }}
                                    after={{ name: diff.file, contents: diff.after }}
                                  />
                                </div>
                              </Show>
                            </Accordion.Content>
                          </Accordion.Item>
                        )
                      }}
                    </For>
                  </Accordion>
                </div>
              </Show>
            </Collapsible.Content>
          </Collapsible>
        </div>
      </Show>
    </div>
  )
}
