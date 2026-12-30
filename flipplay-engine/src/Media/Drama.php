<?php

declare(strict_types=1);

namespace FlipPlay\Media;

final class Drama extends Media
{
    public function __construct(
        int $id,
        string $title,
        string $genre,
        int $year,
        float $rating,
        private int $episodes,
        private string $network,
        private string $country
    ) {
        parent::__construct($id, $title, $genre, $year, $rating);
    }

    public function getType(): string
    {
        return 'Drama';
    }

    public function getDetails(): string
    {
        return sprintf(
            '%d episode - %s - %s',
            $this->episodes,
            $this->network,
            $this->country
        );
    }

    public function getEpisodes(): int
    {
        return $this->episodes;
    }

    public function getNetwork(): string
    {
        return $this->network;
    }

    public function getCountry(): string
    {
        return $this->country;
    }
}
