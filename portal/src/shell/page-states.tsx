import {
  Alert,
  AlertDescription,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
  Spinner,
  Stack,
} from '@furiosa-ai/ui-kit/components'
import { Component, type ReactNode } from 'react'
import { MainRegion } from './regions'

// While a page's data loads: the old viewer's "Loading…" in a dashed box. The spinner is the status that assistive
// technology announces; the visible word repeats it, so it is hidden from that technology.
export function PageLoading(): React.JSX.Element {
  return (
    <Empty variant="outline">
      <Stack align="center" direction="row" gap="sm">
        <Spinner label="Loading the data" size="sm" />
        <span aria-hidden="true">Loading…</span>
      </Stack>
    </Empty>
  )
}

// When the data could not be loaded, worded as the old viewer words it (common.js:325).
export function PageFailed({ message }: { message: string }): React.JSX.Element {
  return (
    <Alert variant="destructive">
      <AlertDescription>Could not load the data: {message}</AlertDescription>
    </Alert>
  )
}

// A page that throws while it draws (a run file the producer wrote in an unexpected form, say) is replaced by the
// failure alert inside the shell, as the old router's catch does (common.js:320-325), instead of taking the whole
// app down. A new `resetKey` (the address) draws the page afresh after a failure; while nothing failed it changes
// nothing, so a pick does not remount the page and focus stays where it was (Codex review, 11 Dec).
export class PageBoundary extends Component<{ resetKey: unknown; children: ReactNode }, { message: string | null }> {
  override state = { message: null as string | null }
  static getDerivedStateFromError(e: unknown): { message: string } {
    return { message: e instanceof Error ? e.message : String(e) }
  }
  override componentDidUpdate(previous: { resetKey: unknown }): void {
    if (this.state.message !== null && previous.resetKey !== this.props.resetKey) this.setState({ message: null })
  }
  override render(): ReactNode {
    // In a main area of its own (feedback round 1, F3): at 60rem and wider only a region is drawn under the bar.
    return this.state.message === null ? (
      this.props.children
    ) : (
      <MainRegion label="Page" className="portal-one-page">
        <PageFailed message={this.state.message} />
      </MainRegion>
    )
  }
}

// When there is nothing to show: a title and, if given, what to do about it.
export function PageEmpty({ title, children }: { title: string; children?: ReactNode }): React.JSX.Element {
  return (
    <Empty variant="outline">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {children !== undefined && <EmptyDescription>{children}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  )
}
