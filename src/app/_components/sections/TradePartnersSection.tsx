import type React from "react";

const seasons = [
    ["High Season", "June – September"],
    ["Festive / Peak Season", "December – February"],
    ["Low Season", "March – May and October – November"],
];

export const TradePartnersSection = () => {
    return (
        <section className="homepage wf-section pt-12 pb-16">
            <div className="container mx-auto px-4">
                <div className="max-width-text align-center policy-text">
                    <h1 className="policy-heading center-text">
                        Trade Partner Information Sheet – 2027
                    </h1>

                    <Heading>1. Introduction</Heading>
                    <p>
                        Le Bambou Gorilla Lodge is pleased to welcome
                        partnerships with tour operators, travel agencies and
                        Destination Management Companies (DMCs) interested in
                        offering quality accommodation and hospitality to
                        travellers visiting Rwanda.
                    </p>
                    <p>
                        Located in Kinigi, near Volcanoes National Park, our
                        lodge offers a peaceful environment, comfortable
                        accommodation and convenient access to gorilla trekking
                        and other tourism activities in the region.
                    </p>
                    <p>
                        We look forward to developing long-term, reliable and
                        mutually beneficial partnerships with our trade
                        partners.
                    </p>

                    <Heading>2. Seasonal Periods – 2027</Heading>
                    <p>Our indicative seasonal calendar is as follows:</p>
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-[#eaecf0]">
                                <th className="py-2 pr-4">Season</th>
                                <th className="py-2">Period</th>
                            </tr>
                        </thead>
                        <tbody>
                            {seasons.map(([season, period]) => (
                                <tr key={season} className="border-b border-[#eaecf0]">
                                    <td className="py-2 pr-4">{season}</td>
                                    <td className="py-2">{period}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <Heading>3. Room Rates</Heading>
                    <p>We offer two categories of rates to our partners:</p>
                    <List>
                        <li>
                            <strong>Rack Rates:</strong> Standard published
                            accommodation rates.
                        </li>
                        <li>
                            <strong>Special Tour Operator (STO) Rates:</strong>{" "}
                            Preferential rates offered to recognized tour
                            operators and travel agencies.
                        </li>
                    </List>
                    <p>
                        Please contact our reservations team for the 2027 Room
                        Rates, including the applicable prices and meal-plan
                        options. All rates are subject to availability and
                        confirmation.
                    </p>

                    <Heading>4. Booking Procedures</Heading>
                    <List>
                        <li>
                            All reservations are subject to availability and
                            written confirmation.
                        </li>
                        <li>
                            Booking requests should be submitted through our
                            reservations team.
                        </li>
                        <li>
                            Requests should include arrival and departure dates,
                            number of guests, room requirements and preferred
                            meal plan.
                        </li>
                        <li>
                            Tour operators are encouraged to make reservations in
                            advance, particularly during high season.
                        </li>
                        <li>
                            Rooming lists should be submitted before arrival for
                            group bookings.
                        </li>
                        <li>
                            Special dietary requirements and other guest
                            preferences should be communicated in advance.
                        </li>
                        <li>
                            Any amendments to confirmed reservations must be
                            communicated in writing and are subject to
                            availability.
                        </li>
                    </List>

                    <Heading>5. Payment Terms</Heading>
                    <p>
                        Payment arrangements will be agreed individually at the
                        time of booking confirmation.
                    </p>
                    <p>
                        The applicable deposit requirements, balance payment
                        deadlines and payment methods will be communicated by
                        our reservations team for each reservation.
                    </p>
                    <p>All payments must follow the agreed terms and conditions.</p>

                    <Heading>6. Cancellation and Amendment Policy</Heading>
                    <p>
                        Cancellation conditions will be agreed individually
                        depending on the nature of the reservation, group size,
                        length of stay and booking arrangements.
                    </p>
                    <p>
                        Applicable cancellation deadlines and charges will be
                        communicated and agreed upon at the time of booking
                        confirmation.
                    </p>
                    <p>
                        Amendments are subject to availability and mutual
                        agreement.
                    </p>

                    <Heading>7. Group Booking Benefits</Heading>
                    <p>
                        Le Bambou Gorilla Lodge welcomes group reservations and
                        offers the following benefits:
                    </p>
                    <List>
                        <li>
                            <strong>Complimentary Tour Leader Accommodation:</strong>{" "}
                            For qualifying large groups, one complimentary single
                            room for the Tour Leader on a Bed & Breakfast (B&B)
                            basis.
                        </li>
                        <li>
                            <strong>Group Meals:</strong> Lunch or dinner can be
                            arranged at USD 30 per person, per meal.
                        </li>
                        <li>
                            <strong>Customized Arrangements:</strong> Special
                            accommodation and meal arrangements can be discussed
                            depending on group size and requirements.
                        </li>
                    </List>
                    <p>
                        The complimentary Tour Leader accommodation is subject
                        to prior agreement and confirmation.
                    </p>

                    <Heading>8. Transportation Services</Heading>
                    <p>
                        We can organize transportation for guests and groups
                        travelling between Kigali, Le Bambou Gorilla Lodge and
                        other destinations in Rwanda.
                    </p>
                    <p>
                        <strong>Transportation rate: USD 250 per day.</strong>
                    </p>
                    <p>The service includes:</p>
                    <List>
                        <li>Fuel consumption.</li>
                        <li>Parking fees.</li>
                        <li>Driver-guide allowance.</li>
                        <li>Mineral water for guests.</li>
                    </List>
                    <p>
                        Transportation services should be requested and
                        confirmed in advance. Special itineraries and
                        longer-distance transfers can be discussed separately.
                    </p>

                    <Heading>9. Commission and Partnership Arrangements</Heading>
                    <p>
                        We value our relationships with tour operators and
                        travel agencies and are open to establishing mutually
                        beneficial commercial partnerships.
                    </p>
                    <p>
                        Commission arrangements will be agreed individually with
                        each partner, depending on the nature and volume of
                        business, agreed rates and partnership conditions.
                    </p>
                    <p>
                        Long-term cooperation and regular business referrals are
                        highly appreciated.
                    </p>

                    <Heading>10. Special Offers</Heading>
                    <p>
                        Le Bambou Gorilla Lodge welcomes discussions on special
                        offers for:
                    </p>
                    <List>
                        <li>Regular tour operator partners.</li>
                        <li>Large group reservations.</li>
                        <li>Extended stays.</li>
                        <li>Special travel packages and seasonal promotions.</li>
                    </List>
                    <p>
                        Any special offers will be communicated separately and
                        will be subject to availability and prior confirmation.
                    </p>

                    <Heading>11. Our Commitment</Heading>
                    <p>
                        Our commitment is to provide our guests and partners
                        with:
                    </p>
                    <List>
                        <li>Comfortable accommodation.</li>
                        <li>Warm Rwandan hospitality.</li>
                        <li>Professional reservations and guest services.</li>
                        <li>
                            Flexible arrangements for individual travellers and
                            groups.
                        </li>
                        <li>Reliable cooperation with our tourism partners.</li>
                    </List>
                    <p>
                        We sincerely appreciate your interest in working with Le
                        Bambou Gorilla Lodge and look forward to building a
                        successful and lasting partnership.
                    </p>

                    <Heading>Management & Reservations</Heading>
                    <p>
                        Le Bambou Gorilla Lodge
                        <br />
                        Kinigi, Musanze District, Rwanda
                        <br />
                        Website: www.lebambougorillalodge.com
                        <br />
                        Tel/WhatsApp:{" "}
                        <a href="https://wa.me/250788307374" className="underline">
                            +250 788 307 374
                        </a>
                    </p>
                </div>
            </div>
        </section>
    );
};

const Heading = ({ children }: { children: React.ReactNode }) => (
    <h2 className="mt-10 mb-4">{children}</h2>
);

const List = ({ children }: { children: React.ReactNode }) => (
    <ul className="list-disc pl-6 mb-4">{children}</ul>
);
