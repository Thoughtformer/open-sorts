VAR route = 0
VAR signal = "Follow the signal"

At dusk, a signal blinks from the far side of the city. Your bike light flickers once.

* [{signal}]
    { route == 0:
        -> observatory
    - else:
        -> garden
    }
* [Take the quiet road home]
    -> home

=== observatory ===
You climb the observatory stairs and find a telescope turned toward a new comet.
-> END

=== garden ===
Beyond a locked-looking gate, neighbors are tending a rooftop garden under strings of lights.
-> END

=== home ===
You take the canal path home and leave a note about the signal for tomorrow.
-> END
