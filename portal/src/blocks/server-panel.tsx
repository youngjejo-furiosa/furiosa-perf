import { Code, Empty, EmptyDescription, EmptyHeader, MetadataList, MetadataListItem, Stack } from '@furiosa-ai/ui-kit/components'
import type { ServerCommand } from '../domain/commands'
import { Panel } from '../shell'
import { CommandBlock } from './command-block'

// The Server panel of Run details (run.js:48-53): how the server was started, as one would type it, with Copy on
// the block, then its feature flags. A run that recorded no server command (null, from serverOf) says so.
export function ServerPanel({ server }: { server: ServerCommand | null }): React.JSX.Element {
  return (
    <Panel title="Server">
      <ServerBody server={server} />
    </Panel>
  )
}

// What the Server panel holds, without the panel: the run drawer draws it under its own heading (D46).
export function ServerBody({ server }: { server: ServerCommand | null }): React.JSX.Element {
  return server ? (
    <Stack gap="md">
      <CommandBlock command={server.command} label="Server command" />
      {server.flags.length > 0 && (
        <MetadataList>
          <MetadataListItem label="Feature flags">
            <Stack direction="row" gap="sm" wrap>
              {server.flags.map((flag, i) => (
                <Code key={i}>{flag}</Code>
              ))}
            </Stack>
          </MetadataListItem>
        </MetadataList>
      )}
    </Stack>
  ) : (
    <Empty size="sm">
      <EmptyHeader>
        <EmptyDescription>The server command was not recorded.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
