<?php

declare(strict_types=1);

namespace PageMeister\Builder;

final class ReusableContentResolver
{
    private ReusableLibraryRepository $libraryRepository;

    public function __construct(?ReusableLibraryRepository $libraryRepository = null)
    {
        $this->libraryRepository = $libraryRepository ?? new ReusableLibraryRepository();
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return PageModelSchema::BuilderPageModel
     */
    public function resolveLinkedComponents(array $page): array
    {
        $nodes = is_array($page['nodes'] ?? null) ? $page['nodes'] : [];

        if ($nodes === []) {
            return $page;
        }

        $resolvedPage = $page;
        $libraryCache = [];

        foreach (array_keys($nodes) as $nodeId) {
            if (! is_string($nodeId) || $nodeId === '') {
                continue;
            }

            $node = $resolvedPage['nodes'][$nodeId] ?? null;

            if (! is_array($node)) {
                continue;
            }

            $reusableSource = $node['meta']['reusableSource'] ?? null;

            if (! is_array($reusableSource)) {
                continue;
            }

            $kind = is_string($reusableSource['kind'] ?? null) ? $reusableSource['kind'] : '';
            $syncMode = is_string($reusableSource['syncMode'] ?? null) ? $reusableSource['syncMode'] : '';
            $libraryId = is_string($reusableSource['libraryId'] ?? null) ? $reusableSource['libraryId'] : '';

            if ($kind !== 'global-component' || $syncMode !== 'linked' || $libraryId === '') {
                continue;
            }

            if (! array_key_exists($libraryId, $libraryCache)) {
                $libraryCache[$libraryId] = $this->libraryRepository->loadEntryByLibraryId($libraryId);
            }

            $libraryItem = $libraryCache[$libraryId];

            if (! is_array($libraryItem)) {
                continue;
            }

            $libraryUpdatedAt = is_string($libraryItem['updatedAt'] ?? null) ? $libraryItem['updatedAt'] : '';
            $nodeUpdatedAt = is_string($reusableSource['updatedAt'] ?? null) ? $reusableSource['updatedAt'] : '';

            if ($libraryUpdatedAt !== '' && $libraryUpdatedAt === $nodeUpdatedAt) {
                continue;
            }

            $fragment = $libraryItem['payload']['fragment'] ?? null;

            if (! $this->isSingleRootFragment($fragment)) {
                continue;
            }

            $resolvedPage = $this->replaceLinkedNode($resolvedPage, $nodeId, $fragment, $libraryItem);
        }

        return $resolvedPage;
    }

    /**
     * @param mixed $fragment
     */
    private function isSingleRootFragment(mixed $fragment): bool
    {
        return is_array($fragment)
            && is_array($fragment['rootNodeIds'] ?? null)
            && count($fragment['rootNodeIds']) === 1
            && is_array($fragment['nodes'] ?? null);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param array{rootNodeIds:list<string>, nodes:array<string, PageModelSchema::BuilderNode>} $fragment
     * @param array<string, mixed> $libraryItem
     * @return PageModelSchema::BuilderPageModel
     */
    private function replaceLinkedNode(array $page, string $rootNodeId, array $fragment, array $libraryItem): array
    {
        $currentRoot = $page['nodes'][$rootNodeId] ?? null;
        $templateRootId = $fragment['rootNodeIds'][0] ?? null;
        $templateRoot = is_string($templateRootId) ? ($fragment['nodes'][$templateRootId] ?? null) : null;

        if (! is_array($currentRoot) || ! is_string($templateRootId) || ! is_array($templateRoot)) {
            return $page;
        }

        $page['nodes'] = is_array($page['nodes'] ?? null) ? $page['nodes'] : [];
        $removableIds = array_filter(
            $this->collectSubtreeNodeIds($page, $rootNodeId),
            static fn (string $nodeId): bool => $nodeId !== $rootNodeId
        );

        foreach ($removableIds as $nodeId) {
            unset($page['nodes'][$nodeId]);
        }

        $idMap = [];

        foreach ($fragment['nodes'] as $nodeId => $node) {
            if (! is_string($nodeId) || ! is_array($node)) {
                continue;
            }

            $idMap[$nodeId] = $nodeId === $templateRootId
                ? $rootNodeId
                : $this->generateNodeId(is_string($node['type'] ?? null) ? $node['type'] : 'node');
        }

        $now = gmdate('c');

        foreach ($fragment['nodes'] as $nodeId => $node) {
            if (! is_string($nodeId) || ! is_array($node) || ! isset($idMap[$nodeId])) {
                continue;
            }

            $mappedId = $idMap[$nodeId];
            $nextNode = $node;
            $nextNode['id'] = $mappedId;
            $nextNode['parentId'] = $nodeId === $templateRootId
                ? ($currentRoot['parentId'] ?? null)
                : $this->mapNodeId($idMap, $node['parentId'] ?? null);
            $nextNode['childIds'] = array_values(array_filter(array_map(
                fn (mixed $childId): ?string => $this->mapNodeId($idMap, is_string($childId) ? $childId : null),
                is_array($node['childIds'] ?? null) ? $node['childIds'] : []
            )));
            $nextNode['meta'] = is_array($nextNode['meta'] ?? null) ? $nextNode['meta'] : [];
            $nextNode['meta']['createdAt'] = $nodeId === $templateRootId
                ? (is_string($currentRoot['meta']['createdAt'] ?? null) ? $currentRoot['meta']['createdAt'] : $now)
                : $now;
            $nextNode['meta']['updatedAt'] = $now;
            $nextNode['meta']['locked'] = true;

            if ($nodeId === $templateRootId) {
                $nextNode['meta']['reusableSource'] = [
                    'kind' => 'global-component',
                    'libraryId' => $libraryItem['id'] ?? '',
                    'syncMode' => 'linked',
                    'label' => is_string($libraryItem['title'] ?? null) ? $libraryItem['title'] : '',
                    'updatedAt' => is_string($libraryItem['updatedAt'] ?? null) ? $libraryItem['updatedAt'] : $now,
                ];
            } else {
                unset($nextNode['meta']['reusableSource']);
            }

            $page['nodes'][$mappedId] = $nextNode;
        }

        $page['meta'] = is_array($page['meta'] ?? null) ? $page['meta'] : [];
        $page['meta']['updatedAt'] = $now;

        return $page;
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return list<string>
     */
    private function collectSubtreeNodeIds(array $page, string $rootNodeId): array
    {
        $queue = [$rootNodeId];
        $visited = [];

        while ($queue !== []) {
            $nodeId = array_pop($queue);

            if (! is_string($nodeId) || $nodeId === '') {
                continue;
            }

            $visited[] = $nodeId;
            $node = $page['nodes'][$nodeId] ?? null;

            if (! is_array($node) || ! is_array($node['childIds'] ?? null)) {
                continue;
            }

            foreach ($node['childIds'] as $childId) {
                if (is_string($childId) && $childId !== '') {
                    $queue[] = $childId;
                }
            }
        }

        return array_values(array_unique($visited));
    }

    /**
     * @param array<string, string> $idMap
     */
    private function mapNodeId(array $idMap, ?string $nodeId): ?string
    {
        if ($nodeId === null || $nodeId === '') {
            return null;
        }

        return $idMap[$nodeId] ?? null;
    }

    private function generateNodeId(string $type): string
    {
        return sprintf('node_%s_%s', sanitize_key($type), wp_generate_uuid4());
    }
}
